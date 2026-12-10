// Pure helpers for per-site current-tab network response inspection.
//
// Shared between the runtime-registered MAIN-world hook (entrypoints/netcap.content.ts),
// the isolated-world store (entrypoints/netcap-store.content.ts), the background worker
// (entrypoints/background.ts), the agent loop (lib/agent/loop.ts), and node unit tests
// (test/netcap.test.ts). No DOM or chrome.* imports.

export const NETCAP_HOSTS_KEY = 'netcap.hosts';
export const NETCAP_MSG_TAG = '__ve_netcap_msg__';
export const NETCAP_MAIN_SCRIPT_ID = 've-netcap-main';
export const NETCAP_STORE_SCRIPT_ID = 've-netcap-store';
export const NETCAP_MAX_ENTRIES = 150;
export const NETCAP_MAX_BODY_CHARS = 2_000_000;
export const NETCAP_MAX_TOTAL_BODY_CHARS = 12_000_000;
export const NETCAP_DEFAULT_READ_CHARS = 16_000;
export const NETCAP_MAX_READ_CHARS = 60_000;

export interface CapturedRequest {
  id: number;
  url: string;
  method: string;
  kind: 'fetch' | 'xhr';
  status: number;
  statusText: string;
  contentType: string;
  /** Length in characters of the captured body (or 0 if skipped/empty). */
  size: number;
  startedAt: number;
  durationMs: number;
  truncated: boolean;
  skippedReason?: string;
  headers: Record<string, string>;
  body?: string;
}

export interface NetcapSummaryItem {
  id: number;
  url: string;
  method: string;
  kind: 'fetch' | 'xhr';
  status: number;
  statusText: string;
  contentType: string;
  size: number;
  startedAt: number;
  durationMs: number;
  ageMs: number;
  hasBody: boolean;
  truncated: boolean;
  skippedReason?: string;
}

export interface NetcapListOptions {
  filter?: string;
  method?: string;
  status?: number;
  limit?: number;
}

export interface NetcapListResult {
  active: boolean;
  /** Whether network capture is toggled on for this tab's host. */
  enabled?: boolean;
  /** Normalized hostname of the tab, when http(s). */
  host?: string;
  startedAt: number;
  totalCaptured: number;
  shown: number;
  requests: NetcapSummaryItem[];
}

export interface NetcapReadOptions {
  id: number;
  offset?: number;
  maxChars?: number;
  search?: string;
}

export type NetcapReadResult =
  | {
      ok: true;
      request: Omit<CapturedRequest, 'body'>;
      offset: number;
      returnedChars: number;
      totalChars: number;
      hasMore: boolean;
      nextOffset: number | null;
      body: string;
      search?: { query: string; matches: number; shown: number };
    }
  | { ok: false; error: string };

// ---------- Per-site allowlist helpers ----------

/**
 * Normalize an http(s) URL or bare hostname into a clean lowercase hostname for per-site capture.
 * Rejects non-http(s) URLs (chrome://, about:, file://, extension pages) and malformed hosts.
 */
export function normalizeNetcapHost(input: string): string | null {
  const raw = String(input ?? '').trim();
  if (!raw) return null;
  try {
    if (/^[a-z][a-z0-9+.-]*:\/\//i.test(raw)) {
      const u = new URL(raw);
      if (u.protocol !== 'http:' && u.protocol !== 'https:') return null;
      const host = u.hostname.toLowerCase();
      return host || null;
    }
    if (raw.includes(':')) {
      // Bare non-http scheme like about:blank or host:port
      if (!/^[a-z0-9.-]+:\d+$/i.test(raw)) return null;
      const host = raw.split(':')[0]!.toLowerCase();
      return host || null;
    }
    const u = new URL(`https://${raw}`);
    const host = u.hostname.toLowerCase();
    return host && !host.includes('/') && !host.includes('*') ? host : null;
  } catch {
    return null;
  }
}

/** Exact-host Chrome match pattern for dynamic content script registration. */
export function netcapMatchPattern(host: string): string {
  return `*://${host}/*`;
}

/** Clean, deduplicate, and sort a stored host list. */
export function normalizeNetcapHosts(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  const set = new Set<string>();
  for (const item of raw) {
    if (typeof item !== 'string') continue;
    const h = normalizeNetcapHost(item);
    if (h) set.add(h);
  }
  return [...set].sort();
}

/** Whether network capture is enabled for this URL or hostname. */
export function isNetcapHostEnabled(hosts: readonly string[], urlOrHost: string): boolean {
  const h = normalizeNetcapHost(urlOrHost);
  return h !== null && hosts.includes(h);
}

/** Add or remove one host from the enabled list. */
export function toggleNetcapHost(hosts: readonly string[], urlOrHost: string, enabled?: boolean): string[] {
  const h = normalizeNetcapHost(urlOrHost);
  const next = new Set(normalizeNetcapHosts(hosts));
  if (!h) return [...next].sort();
  const shouldEnable = enabled ?? !next.has(h);
  if (shouldEnable) next.add(h);
  else next.delete(h);
  return [...next].sort();
}

// ---------- Header redaction & body filtering ----------

/**
 * Headers that must never be stored or exposed to the assistant.
 * Matches explicit auth/cookie names plus any header containing auth, cookie, token, secret, or key.
 */
const SENSITIVE_HEADER_RE =
  /^(authorization|proxy-authorization|cookie|set-cookie|www-authenticate|proxy-authenticate|x-goog-authuser|x-goog-visitor-id|x-session-id)$|(auth|cookie|token|secret|api[-_]?key|session)/i;

/** Strip sensitive headers and normalize names to lowercase. */
export function sanitizeHeaders(pairs: Iterable<[string, string]>): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [rawKey, rawVal] of pairs) {
    const key = String(rawKey ?? '').trim().toLowerCase();
    if (!key) continue;
    if (SENSITIVE_HEADER_RE.test(key)) continue;
    const val = String(rawVal ?? '').trim();
    if (val) out[key] = val.length > 300 ? `${val.slice(0, 299)}…` : val;
  }
  return out;
}

/** Parse XHR `getAllResponseHeaders()` text into redacted key/value pairs. */
export function parseRawHeaders(raw: string): Record<string, string> {
  if (!raw) return {};
  const pairs: Array<[string, string]> = [];
  for (const line of raw.split(/\r?\n/)) {
    const idx = line.indexOf(':');
    if (idx <= 0) continue;
    pairs.push([line.slice(0, idx), line.slice(idx + 1)]);
  }
  return sanitizeHeaders(pairs);
}

const STREAM_CT_RE = /^text\/event-stream$/i;
const BINARY_CT_RE =
  /^(image|video|audio|font)\/|application\/(octet-stream|pdf|zip|gzip|wasm|x-protobuf|grpc|vnd\.apple\.mpegurl|dash\+xml)/i;
const TEXT_CT_RE = /(json|text\/|javascript|ecmascript|xml|html|graphql|x-www-form-urlencoded|\+json|\+xml)/i;
const BINARY_URL_RE =
  /\.(mp4|m4s|m4a|m4v|webm|ts|mp3|ogg|wav|flac|png|jpe?g|gif|webp|avif|ico|svgz|woff2?|ttf|otf|eot|pdf|zip|gz|br|wasm)(\?|$)/i;

/**
 * Decide whether a response body should be buffered as text/JSON, or skipped to avoid
 * binary/media/SSE-stream bloat.
 */
export function shouldCaptureBody(contentType: string, url: string): { capture: true } | { capture: false; reason: string } {
  const ct = (contentType || '').split(';')[0]?.trim().toLowerCase() ?? '';
  if (ct && STREAM_CT_RE.test(ct)) return { capture: false, reason: 'streaming (text/event-stream)' };
  if (ct && BINARY_CT_RE.test(ct)) return { capture: false, reason: `binary (${ct})` };
  if (ct && TEXT_CT_RE.test(ct)) return { capture: true };
  if (BINARY_URL_RE.test(url)) return { capture: false, reason: 'media/binary URL' };
  if (ct) return { capture: false, reason: `non-text (${ct})` };
  return { capture: true };
}

/** Cap runaway URL length in stored metadata. */
export function cleanUrlForRecord(url: string): string {
  const s = String(url || '').trim();
  return s.length > 1000 ? `${s.slice(0, 999)}…` : s;
}

// ---------- Bounded isolated-world ring buffer ----------

export interface NetcapStore {
  readonly startedAt: number;
  record(entry: Omit<CapturedRequest, 'id'>): CapturedRequest;
  list(opts?: NetcapListOptions, now?: number): NetcapListResult;
  read(opts: NetcapReadOptions): NetcapReadResult;
}

export function createNetcapStore(
  startedAt = Date.now(),
  limits: { maxEntries?: number; maxBodyChars?: number; maxTotalChars?: number } = {},
): NetcapStore {
  const maxEntries = limits.maxEntries ?? NETCAP_MAX_ENTRIES;
  const maxBodyChars = limits.maxBodyChars ?? NETCAP_MAX_BODY_CHARS;
  const maxTotalChars = limits.maxTotalChars ?? NETCAP_MAX_TOTAL_BODY_CHARS;

  let nextId = 1;
  let totalBodyChars = 0;
  const entries: CapturedRequest[] = [];

  function dropBody(e: CapturedRequest, reason: string) {
    if (e.body !== undefined) {
      totalBodyChars -= e.body.length;
      e.body = undefined;
      if (!e.skippedReason) e.skippedReason = reason;
    }
  }

  function evict() {
    while (entries.length > maxEntries) {
      const oldest = entries.shift();
      if (oldest && oldest.body !== undefined) totalBodyChars -= oldest.body.length;
    }
    for (let i = 0; i < entries.length && totalBodyChars > maxTotalChars; i++) {
      // Never evict the newest entry we just recorded.
      if (i === entries.length - 1) break;
      const e = entries[i]!;
      if (e.body !== undefined) dropBody(e, 'evicted (buffer limit)');
    }
  }

  return {
    startedAt,
    record(raw) {
      let body = raw.body;
      let truncated = raw.truncated;
      let size = raw.size;
      if (body !== undefined) {
        if (body.length > maxBodyChars) {
          body = body.slice(0, maxBodyChars);
          truncated = true;
        }
        size = body.length;
        totalBodyChars += body.length;
      }
      const item: CapturedRequest = {
        ...raw,
        id: nextId++,
        url: cleanUrlForRecord(raw.url),
        method: (raw.method || 'GET').toUpperCase(),
        size,
        truncated,
        ...(body !== undefined ? { body } : {}),
      };
      entries.push(item);
      evict();
      return item;
    },

    list(opts = {}, now = Date.now()) {
      const filter = (opts.filter ?? '').trim().toLowerCase();
      const method = (opts.method ?? '').trim().toUpperCase();
      const status = typeof opts.status === 'number' && Number.isFinite(opts.status) ? opts.status : null;
      const limit = Math.max(1, Math.min(100, Math.floor(Number(opts.limit) || 40)));

      const matched = entries.filter((e) => {
        if (filter && !e.url.toLowerCase().includes(filter) && !e.contentType.toLowerCase().includes(filter)) return false;
        if (method && e.method !== method) return false;
        if (status !== null && e.status !== status) return false;
        return true;
      });
      // Newest first so recent SPA navigations / API calls appear at the top.
      const slice = matched.slice(-limit).reverse();
      return {
        active: true,
        enabled: true,
        startedAt,
        totalCaptured: entries.length,
        shown: slice.length,
        requests: slice.map((e) => ({
          id: e.id,
          url: e.url,
          method: e.method,
          kind: e.kind,
          status: e.status,
          statusText: e.statusText,
          contentType: e.contentType,
          size: e.size,
          startedAt: e.startedAt,
          durationMs: e.durationMs,
          ageMs: Math.max(0, now - e.startedAt),
          hasBody: e.body !== undefined,
          truncated: e.truncated,
          ...(e.skippedReason ? { skippedReason: e.skippedReason } : {}),
        })),
      };
    },

    read(opts) {
      const id = Number(opts.id);
      const found = entries.find((e) => e.id === id);
      if (!found) {
        return { ok: false, error: `No captured request with id ${opts.id}. Call list_network_requests to see available ids.` };
      }
      return sliceCapturedResponse(found, opts);
    },
  };
}

/** Paginate or search a captured response body without exceeding the character budget. */
export function sliceCapturedResponse(entry: CapturedRequest, opts: Omit<NetcapReadOptions, 'id'> = {}): NetcapReadResult {
  const { body, ...meta } = entry;
  if (body === undefined) {
    return {
      ok: false,
      error: `Request #${entry.id} (${entry.method} ${entry.url}) has no captured text body${entry.skippedReason ? `: ${entry.skippedReason}` : ''}.`,
    };
  }
  const maxChars = Math.max(500, Math.min(NETCAP_MAX_READ_CHARS, Math.floor(Number(opts.maxChars) || NETCAP_DEFAULT_READ_CHARS)));
  const totalChars = body.length;
  const query = typeof opts.search === 'string' ? opts.search.trim() : '';

  if (query) {
    const lower = body.toLowerCase();
    const needle = query.toLowerCase();
    const snippets: string[] = [];
    let pos = 0;
    let totalMatches = 0;
    let usedChars = 0;
    const context = 180;
    let lastEnd = -1;

    while (pos < lower.length) {
      const idx = lower.indexOf(needle, pos);
      if (idx === -1) break;
      totalMatches++;
      const start = Math.max(0, idx - context);
      const end = Math.min(body.length, idx + needle.length + context);
      if (start >= lastEnd) {
        const piece = `[offset ${start}..${end}]\n${body.slice(start, end)}`;
        if (usedChars + piece.length + 6 <= maxChars) {
          snippets.push(piece);
          usedChars += piece.length + 6;
          lastEnd = end;
        }
      }
      pos = idx + Math.max(1, needle.length);
    }
    const text = snippets.length
      ? snippets.join('\n---\n')
      : `No occurrences of "${query}" in request #${entry.id} (${totalChars.toLocaleString('en-US')} chars).`;
    return {
      ok: true,
      request: meta,
      offset: 0,
      returnedChars: text.length,
      totalChars,
      hasMore: false,
      nextOffset: null,
      body: text,
      search: { query, matches: totalMatches, shown: snippets.length },
    };
  }

  const offset = Math.max(0, Math.min(totalChars, Math.floor(Number(opts.offset) || 0)));
  const chunk = body.slice(offset, offset + maxChars);
  const next = offset + chunk.length;
  const hasMore = next < totalChars;
  return {
    ok: true,
    request: meta,
    offset,
    returnedChars: chunk.length,
    totalChars,
    hasMore,
    nextOffset: hasMore ? next : null,
    body: chunk,
  };
}

function fmtSize(chars: number): string {
  if (chars < 1024) return `${chars} B`;
  if (chars < 1024 * 1024) return `${(chars / 1024).toFixed(1)} KB`;
  return `${(chars / (1024 * 1024)).toFixed(2)} MB`;
}

/** Format `list_network_requests` output cleanly for the assistant. */
export function formatNetworkList(res: NetcapListResult): string {
  if (res.enabled === false) {
    const where = res.host ? ` for ${res.host}` : ' for this site';
    return (
      `Network capture is off${where} (per-site opt-in). ` +
      'Ask the user to turn on "Network capture" in the side panel "…" menu and reload the tab if they want you to inspect fetch/XHR responses here.'
    );
  }
  if (!res.active) {
    const where = res.host ? ` for ${res.host}` : '';
    return (
      `Network capture is enabled${where}, but this tab was loaded before it was turned on. ` +
      'Reload the tab (e.g. run_script("location.reload()", then_wait: { load: "complete" })) to capture page-load and SPA fetch/XHR responses from document_start.'
    );
  }
  const lines: string[] = [
    `Captured ${res.totalCaptured} fetch/XHR request(s) on ${res.host || 'this tab'} (showing ${res.shown}, newest first).`,
  ];
  if (!res.requests.length) {
    lines.push('No matching requests. If the request happened before reload/navigation, reload the tab to capture it from document_start.');
    return lines.join('\n');
  }
  for (const r of res.requests) {
    const ct = r.contentType ? r.contentType.split(';')[0] : 'unknown';
    const bodyNote = r.hasBody
      ? `${fmtSize(r.size)}${r.truncated ? ' (truncated)' : ''}`
      : `no body (${r.skippedReason ?? 'empty'})`;
    const age = r.ageMs < 1000 ? `${r.ageMs}ms ago` : `${Math.round(r.ageMs / 1000)}s ago`;
    lines.push(`#${r.id}  ${r.status || 'ERR'} ${r.method} ${r.url}  [${ct} · ${bodyNote} · ${r.durationMs}ms · ${age}]`);
  }
  lines.push('Call get_network_response with an id to read its body (supports search and offset/max_chars pagination).');
  return lines.join('\n');
}

/** Format `get_network_response` output cleanly for the assistant. */
export function formatNetworkResponse(res: NetcapReadResult): string {
  if (!res.ok) return res.error;
  const r = res.request;
  const headerLines = Object.entries(r.headers)
    .slice(0, 20)
    .map(([k, v]) => `  ${k}: ${v}`);
  const meta: string[] = [
    `Request #${r.id}: ${r.method} ${r.url}`,
    `Status: ${r.status}${r.statusText ? ` ${r.statusText}` : ''} · Type: ${r.contentType || 'unknown'} · Duration: ${r.durationMs}ms · Captured size: ${res.totalChars.toLocaleString('en-US')} chars${r.truncated ? ' (capped)' : ''}`,
  ];
  if (headerLines.length) {
    meta.push('Headers (sensitive headers redacted):');
    meta.push(...headerLines);
  }
  if (res.search) {
    meta.push(
      `Search "${res.search.query}": ${res.search.matches} match(es), showing ${res.search.shown} non-overlapping snippet(s). Use offset/max_chars to read around any offset.`,
    );
  } else {
    const end = res.offset + res.returnedChars;
    meta.push(
      `Body chars ${res.offset}..${end} of ${res.totalChars}` +
        (res.hasMore ? ` (more available: pass offset: ${res.nextOffset})` : ' (end of body)'),
    );
  }
  meta.push('');
  meta.push(res.body);
  return meta.join('\n');
}
