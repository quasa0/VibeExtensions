import assert from 'node:assert/strict';
import test from 'node:test';
import {
  createNetcapStore,
  formatNetworkList,
  formatNetworkResponse,
  isNetcapHostEnabled,
  netcapMatchPattern,
  normalizeNetcapHost,
  parseRawHeaders,
  sanitizeHeaders,
  shouldCaptureBody,
  toggleNetcapHost,
} from '../lib/netcap.ts';
import { TOOLS } from '../lib/agent/tools.ts';

test('per-site host normalization, matching, and toggling', () => {
  assert.equal(normalizeNetcapHost('https://www.YouTube.com/@joerogan/videos'), 'www.youtube.com');
  assert.equal(normalizeNetcapHost('http://127.0.0.1:8080/test'), '127.0.0.1');
  assert.equal(normalizeNetcapHost('chrome://extensions'), null);
  assert.equal(normalizeNetcapHost('about:blank'), null);
  assert.equal(normalizeNetcapHost('file:///tmp/a.html'), null);
  assert.equal(netcapMatchPattern('www.youtube.com'), '*://www.youtube.com/*');

  let hosts: string[] = [];
  hosts = toggleNetcapHost(hosts, 'https://www.youtube.com/watch?v=1', true);
  assert.deepEqual(hosts, ['www.youtube.com']);
  assert.equal(isNetcapHostEnabled(hosts, 'https://www.youtube.com/@joerogan/videos'), true);
  assert.equal(isNetcapHostEnabled(hosts, 'https://mail.google.com/'), false);

  hosts = toggleNetcapHost(hosts, 'example.com', true);
  assert.deepEqual(hosts, ['example.com', 'www.youtube.com']);
  hosts = toggleNetcapHost(hosts, 'www.youtube.com', false);
  assert.deepEqual(hosts, ['example.com']);
});

test('sanitizeHeaders strips cookies, auth, tokens, secrets, and API keys', () => {
  const clean = sanitizeHeaders([
    ['Content-Type', 'application/json; charset=utf-8'],
    ['Authorization', 'Bearer secret-token'],
    ['Set-Cookie', 'SID=abc; HttpOnly'],
    ['Cookie', 'foo=bar'],
    ['X-CSRF-Token', 'xyz'],
    ['X-Goog-Visitor-Id', 'v123'],
    ['X-Api-Key', 'sk-123'],
    ['Cache-Control', 'no-cache'],
  ]);
  assert.deepEqual(clean, {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-cache',
  });
});

test('parseRawHeaders parses CRLF lines and redacts sensitive headers', () => {
  const parsed = parseRawHeaders('content-type: application/json\r\nset-cookie: a=1\r\nx-request-id: req-7\r\n');
  assert.deepEqual(parsed, { 'content-type': 'application/json', 'x-request-id': 'req-7' });
});

test('shouldCaptureBody captures JSON/text and skips SSE streams, video, images, fonts, binary', () => {
  assert.deepEqual(shouldCaptureBody('application/json; charset=utf-8', 'https://www.youtube.com/youtubei/v1/browse'), { capture: true });
  assert.deepEqual(shouldCaptureBody('text/plain', 'https://example.com/data'), { capture: true });
  assert.equal(shouldCaptureBody('text/event-stream', 'https://chatgpt.com/backend-api/conversation').capture, false);
  assert.equal(shouldCaptureBody('text/event-stream; charset=utf-8', 'https://claude.ai/api/stream').capture, false);
  assert.equal(shouldCaptureBody('video/mp4', 'https://rr1.googlevideo.com/videoplayback').capture, false);
  assert.equal(shouldCaptureBody('image/webp', 'https://i.ytimg.com/vi/abc/hqdefault.webp').capture, false);
  assert.equal(shouldCaptureBody('font/woff2', 'https://fonts.gstatic.com/s/a.woff2').capture, false);
  assert.equal(shouldCaptureBody('', 'https://cdn.example.com/chunk.m4s').capture, false);
});

test('ring buffer filters, sorts newest-first, paginates, searches, and evicts oldest bodies', () => {
  const store = createNetcapStore(1000, { maxEntries: 3, maxBodyChars: 1000, maxTotalChars: 1200 });
  store.record({
    url: 'https://www.youtube.com/youtubei/v1/browse?prettyPrint=false',
    method: 'post',
    kind: 'fetch',
    status: 200,
    statusText: 'OK',
    contentType: 'application/json',
    size: 0,
    startedAt: 1100,
    durationMs: 85,
    truncated: false,
    headers: { 'content-type': 'application/json' },
    body: '{"videoId":"abc123","title":"Joe Rogan #2590","descriptionSnippet":"Helen Andrews discusses..."' + ' '.repeat(800) + '}',
  });
  store.record({
    url: 'https://www.youtube.com/api/stats/qoe',
    method: 'get',
    kind: 'xhr',
    status: 204,
    statusText: 'No Content',
    contentType: 'text/plain',
    size: 0,
    startedAt: 1200,
    durationMs: 12,
    truncated: false,
    headers: {},
    body: '',
  });

  const filtered = store.list({ filter: 'youtubei/v1/browse' }, 2500);
  assert.equal(filtered.active, true);
  assert.equal(filtered.totalCaptured, 2);
  assert.equal(filtered.shown, 1);
  assert.equal(filtered.requests[0]?.id, 1);
  assert.equal(filtered.requests[0]?.method, 'POST');

  // Search locates snippet inside JSON payload
  const searched = store.read({ id: 1, search: 'Helen Andrews' });
  assert.equal(searched.ok, true);
  if (searched.ok) {
    assert.equal(searched.search?.matches, 1);
    assert.match(searched.body, /Helen Andrews discusses/);
    assert.match(formatNetworkResponse(searched), /Search "Helen Andrews"/);
  }

  // Pagination slices cleanly with nextOffset
  const page1 = store.read({ id: 1, offset: 0, maxChars: 500 });
  assert.equal(page1.ok, true);
  if (page1.ok) {
    assert.equal(page1.returnedChars, 500);
    assert.equal(page1.hasMore, true);
    assert.equal(page1.nextOffset, 500);
  }

  // Recording a large third entry evicts oldest entry's body to stay under maxTotalChars
  store.record({
    url: 'https://www.youtube.com/youtubei/v1/next',
    method: 'POST',
    kind: 'fetch',
    status: 200,
    statusText: 'OK',
    contentType: 'application/json',
    size: 0,
    startedAt: 1300,
    durationMs: 40,
    truncated: false,
    headers: {},
    body: 'x'.repeat(700),
  });
  const evicted = store.read({ id: 1 });
  assert.equal(evicted.ok, false);
  if (!evicted.ok) assert.match(evicted.error, /evicted/);
});

test('formatNetworkList distinguishes site-disabled from enabled-needs-reload', () => {
  const off = formatNetworkList({ active: false, enabled: false, host: 'www.youtube.com', startedAt: 0, totalCaptured: 0, shown: 0, requests: [] });
  assert.match(off, /Network capture is off for www\.youtube\.com/);
  assert.match(off, /…/);

  const needsReload = formatNetworkList({ active: false, enabled: true, host: 'www.youtube.com', startedAt: 0, totalCaptured: 0, shown: 0, requests: [] });
  assert.match(needsReload, /Reload the tab/);
});

test('agent tools expose list_network_requests, get_network_response, and run_script world option', () => {
  const names = TOOLS.map((t) => t.name);
  assert.ok(names.includes('list_network_requests'));
  assert.ok(names.includes('get_network_response'));
  const runScript = TOOLS.find((t) => t.name === 'run_script');
  assert.ok(runScript);
  const props = (runScript.inputSchema as { properties?: Record<string, { enum?: string[] }> }).properties;
  assert.deepEqual(props?.world?.enum, ['isolated', 'main']);
});
