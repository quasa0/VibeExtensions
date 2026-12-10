// Runtime-registered MAIN-world fetch/XHR hook for explicitly enabled sites ONLY.
//
// Declared with `registration: 'runtime'` so it is NEVER injected on websites unless the user
// explicitly toggles Network capture ON for that host. Holds ZERO historical buffer in MAIN world:
// each captured text/JSON entry (with sensitive headers redacted and binary/SSE skipped) is sent
// one-way to the isolated-world store (entrypoints/netcap-store.content.ts), so third-party page
// scripts or XSS cannot read historical responses.

import {
  NETCAP_MSG_TAG,
  parseRawHeaders,
  sanitizeHeaders,
  shouldCaptureBody,
  type CapturedRequest,
} from '@/lib/netcap';

export default defineContentScript({
  registration: 'runtime',
  exclude: ['safari'],
  main() {
    const flag = Symbol.for('__ve_netcap_hooked__');
    const root = globalThis as unknown as Record<symbol, boolean | undefined>;
    if (root[flag]) return;
    try {
      Object.defineProperty(root, flag, { value: true, enumerable: false, configurable: false, writable: false });
    } catch {
      root[flag] = true;
    }

    function emit(entry: Omit<CapturedRequest, 'id'>) {
      try {
        window.postMessage({ [NETCAP_MSG_TAG]: true, entry }, '*');
      } catch {
        /* ignore */
      }
    }

    function resolveUrl(input: unknown): string {
      try {
        if (typeof input === 'string') return new URL(input, location.href).href;
        if (input instanceof URL) return input.href;
        if (input && typeof input === 'object' && 'url' in input && typeof (input as Request).url === 'string') {
          return new URL((input as Request).url, location.href).href;
        }
      } catch {
        /* fall through */
      }
      return String(input ?? '');
    }

    // ---------- fetch ----------
    const origFetch = globalThis.fetch;
    if (typeof origFetch === 'function') {
      const wrappedFetch: typeof fetch = function (this: unknown, input: RequestInfo | URL, init?: RequestInit) {
        const startedAt = Date.now();
        const url = resolveUrl(input);
        const method =
          (init?.method ?? (input && typeof input === 'object' && 'method' in input ? (input as Request).method : 'GET')) || 'GET';

        const promise = origFetch.apply(this, arguments as unknown as [RequestInfo | URL, RequestInit?]);
        promise.then(
          (res) => {
            try {
              const durationMs = Math.max(0, Date.now() - startedAt);
              const contentType = res.headers?.get?.('content-type') ?? '';
              const headers = res.headers ? sanitizeHeaders(res.headers.entries()) : {};
              const decision = shouldCaptureBody(contentType, url);
              if (!decision.capture) {
                emit({
                  url,
                  method,
                  kind: 'fetch',
                  status: res.status,
                  statusText: res.statusText || '',
                  contentType,
                  size: 0,
                  startedAt,
                  durationMs,
                  truncated: false,
                  skippedReason: decision.reason,
                  headers,
                });
                return;
              }
              const clone = res.clone();
              clone
                .text()
                .then((body) => {
                  emit({
                    url,
                    method,
                    kind: 'fetch',
                    status: res.status,
                    statusText: res.statusText || '',
                    contentType,
                    size: body.length,
                    startedAt,
                    durationMs,
                    truncated: false,
                    headers,
                    body,
                  });
                })
                .catch(() => {
                  emit({
                    url,
                    method,
                    kind: 'fetch',
                    status: res.status,
                    statusText: res.statusText || '',
                    contentType,
                    size: 0,
                    startedAt,
                    durationMs,
                    truncated: false,
                    skippedReason: 'unreadable/opaque body',
                    headers,
                  });
                });
            } catch {
              /* never disrupt the page */
            }
          },
          () => {
            try {
              emit({
                url,
                method,
                kind: 'fetch',
                status: 0,
                statusText: 'network error',
                contentType: '',
                size: 0,
                startedAt,
                durationMs: Math.max(0, Date.now() - startedAt),
                truncated: false,
                skippedReason: 'failed',
                headers: {},
              });
            } catch {
              /* never disrupt the page */
            }
          },
        );
        return promise;
      };
      try {
        globalThis.fetch = wrappedFetch;
      } catch {
        /* read-only fetch on exotic pages */
      }
    }

    // ---------- XMLHttpRequest ----------
    const XHR = globalThis.XMLHttpRequest;
    if (XHR?.prototype) {
      const metaMap = new WeakMap<XMLHttpRequest, { method: string; url: string; startedAt: number }>();
      const origOpen = XHR.prototype.open;
      const origSend = XHR.prototype.send;

      XHR.prototype.open = function (this: XMLHttpRequest, method: string, url: string | URL) {
        try {
          metaMap.set(this, { method: String(method || 'GET'), url: resolveUrl(url), startedAt: 0 });
        } catch {
          /* ignore */
        }
        return origOpen.apply(this, arguments as unknown as Parameters<typeof origOpen>);
      };

      XHR.prototype.send = function (this: XMLHttpRequest) {
        try {
          const meta = metaMap.get(this);
          if (meta) {
            meta.startedAt = Date.now();
            this.addEventListener(
              'loadend',
              () => {
                try {
                  const durationMs = Math.max(0, Date.now() - (meta.startedAt || Date.now()));
                  const contentType = this.getResponseHeader('content-type') ?? '';
                  const headers = parseRawHeaders(this.getAllResponseHeaders?.() ?? '');
                  const decision = shouldCaptureBody(contentType, meta.url);
                  if (!decision.capture) {
                    emit({
                      url: meta.url,
                      method: meta.method,
                      kind: 'xhr',
                      status: this.status,
                      statusText: this.statusText || '',
                      contentType,
                      size: 0,
                      startedAt: meta.startedAt || Date.now(),
                      durationMs,
                      truncated: false,
                      skippedReason: decision.reason,
                      headers,
                    });
                    return;
                  }
                  let body: string | undefined;
                  let skippedReason: string | undefined;
                  const rt = this.responseType;
                  if (rt === '' || rt === 'text') {
                    body = typeof this.responseText === 'string' ? this.responseText : '';
                  } else if (rt === 'json') {
                    body = this.response !== undefined ? JSON.stringify(this.response) : '';
                  } else {
                    skippedReason = `responseType=${rt}`;
                  }
                  emit({
                    url: meta.url,
                    method: meta.method,
                    kind: 'xhr',
                    status: this.status,
                    statusText: this.statusText || '',
                    contentType,
                    size: body?.length ?? 0,
                    startedAt: meta.startedAt || Date.now(),
                    durationMs,
                    truncated: false,
                    ...(skippedReason ? { skippedReason } : {}),
                    headers,
                    ...(body !== undefined ? { body } : {}),
                  });
                } catch {
                  /* never disrupt the page */
                }
              },
              { once: true },
            );
          }
        } catch {
          /* ignore */
        }
        return origSend.apply(this, arguments as unknown as Parameters<typeof origSend>);
      };
    }
  },
});
