// Lightweight MAIN-world network response collector, active by default from document_start.
//
// Wraps window.fetch and XMLHttpRequest on http(s) pages to keep a bounded, memory-capped ring
// buffer of recent text/JSON responses (e.g. SPA API calls like YouTube's /youtubei/v1/browse).
//
// Privacy and safety:
// - Stays completely in-page until the assistant explicitly calls list_network_requests or
//   get_network_response on THIS tab. Nothing is sent anywhere automatically.
// - Never reads or stores request auth headers/cookies; redacts sensitive response headers.
// - Clones fetch responses inside try/catch so streaming and page behaviour are never disrupted.
// - Skips video/audio/image/font/binary bodies so YouTube media chunks never bloat memory.

import {
  createNetcapStore,
  NETCAP_SYMBOL_KEY,
  parseRawHeaders,
  sanitizeHeaders,
  shouldCaptureBody,
  type NetcapStore,
} from '@/lib/netcap';

export default defineContentScript({
  matches: ['http://*/*', 'https://*/*'],
  runAt: 'document_start',
  world: 'MAIN',
  allFrames: false,
  // Safari 16.4 does not support manifest `world: "MAIN"` content scripts.
  exclude: ['safari'],
  main() {
    const sym = Symbol.for(NETCAP_SYMBOL_KEY);
    const root = globalThis as unknown as Record<symbol, NetcapStore | undefined>;
    if (root[sym]) return;

    const store = createNetcapStore(Date.now());
    try {
      Object.defineProperty(root, sym, {
        value: store,
        enumerable: false,
        configurable: false,
        writable: false,
      });
    } catch {
      root[sym] = store;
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
                store.record({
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
              // Clone so the page's own consumer reads the untouched response stream.
              const clone = res.clone();
              clone
                .text()
                .then((body) => {
                  store.record({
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
                  store.record({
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
              store.record({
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
                    store.record({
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
                  store.record({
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
