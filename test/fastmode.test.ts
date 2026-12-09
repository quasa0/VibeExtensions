import assert from 'node:assert/strict';
import test from 'node:test';
import {
  ANTHROPIC_FAST_BETA,
  applyFastMode,
  fastModeStyle,
  isFastModeRejection,
  isOpenAiApiHost,
  resolveFastMode,
  supportsFastMode,
} from '../lib/fastmode.ts';
import { effectiveSettings, fastModeForChat, type Connection } from '../lib/connections.ts';
import type { Settings } from '../lib/types.ts';

test('supportsFastMode matches Anthropic frontier models, ChatGPT/Codex, and api.openai.com only', () => {
  assert.equal(supportsFastMode({ kind: 'anthropic', model: 'claude-opus-5' }), true);
  assert.equal(supportsFastMode({ kind: 'anthropic', model: 'claude-sonnet-5' }), true);
  assert.equal(supportsFastMode({ kind: 'anthropic', model: 'claude-opus-4-6' }), true);
  assert.equal(supportsFastMode({ kind: 'anthropic', model: 'claude-haiku-4-5' }), false);

  assert.equal(supportsFastMode({ kind: 'chatgpt', model: 'gpt-5-codex' }), true);
  assert.equal(supportsFastMode({ kind: 'chatgpt', model: '' }), false);

  assert.equal(supportsFastMode({ kind: 'openai-compatible', model: 'gpt-5', baseUrl: 'https://api.openai.com/v1' }), true);
  assert.equal(supportsFastMode({ kind: 'openai-compatible', model: 'gpt-5', baseUrl: '' }), true);
  assert.equal(supportsFastMode({ kind: 'openai-compatible', model: 'o3', baseUrl: 'https://api.openai.com/v1' }), true);
  assert.equal(supportsFastMode({ kind: 'openai-compatible', model: 'gpt-5', baseUrl: 'http://localhost:11434/v1' }), false);
  assert.equal(supportsFastMode({ kind: 'openai-compatible', model: 'qwen3-coder:30b', baseUrl: 'http://localhost:11434/v1' }), false);
  assert.equal(supportsFastMode({ kind: 'openai-compatible', model: 'gpt-5', baseUrl: 'https://openrouter.ai/api/v1' }), false);

  assert.equal(supportsFastMode({ kind: 'xai', model: 'grok-4.7' }), false);
  assert.equal(fastModeStyle({ kind: 'xai', model: 'grok-4.7-build-fast' }), 'none');
});

test('applyFastMode maps onto each provider wire format and sends nothing when off', () => {
  assert.deepEqual(applyFastMode(false, { kind: 'anthropic', model: 'claude-opus-5' }), { body: {} });
  assert.deepEqual(applyFastMode(true, { kind: 'anthropic', model: 'claude-opus-5' }), {
    body: { speed: 'fast' },
    headers: { 'anthropic-beta': ANTHROPIC_FAST_BETA },
  });
  assert.deepEqual(applyFastMode(true, { kind: 'chatgpt', model: 'gpt-5-codex' }), {
    body: { service_tier: 'priority' },
  });
  assert.deepEqual(applyFastMode(true, { kind: 'openai-compatible', model: 'gpt-5', baseUrl: 'https://api.openai.com/v1' }), {
    body: { service_tier: 'priority' },
  });
  assert.deepEqual(applyFastMode(true, { kind: 'openai-compatible', model: 'gpt-5', baseUrl: 'http://127.0.0.1:8080/v1' }), {
    body: {},
  });
});

test('isFastModeRejection detects 400/422 fast-mode rejections without catching unrelated errors', () => {
  assert.equal(isFastModeRejection(400, '{"error":"Unknown parameter: service_tier"}'), true);
  assert.equal(isFastModeRejection(400, '{"error":"fast-mode beta not enabled for this org"}'), true);
  assert.equal(isFastModeRejection(422, 'speed is not supported on this model'), true);
  assert.equal(isFastModeRejection(500, 'service_tier error'), false);
  assert.equal(isFastModeRejection(400, 'invalid max_tokens value'), false);
});

test('fastMode persistence helpers and effectiveSettings thread the flag cleanly', () => {
  assert.equal(resolveFastMode(true), true);
  assert.equal(resolveFastMode(false), false);
  assert.equal(resolveFastMode(undefined), false);
  assert.equal(isOpenAiApiHost('https://api.openai.com/v1'), true);
  assert.equal(isOpenAiApiHost('https://openrouter.ai/api/v1'), false);

  assert.equal(fastModeForChat({ fastMode: true }, false), true);
  assert.equal(fastModeForChat({ fastMode: false }, true), false);
  assert.equal(fastModeForChat(null, true), true);

  const prefs: Settings = { provider: 'anthropic', baseUrl: '', apiKey: '', model: '', theme: 'dark' };
  const conn: Connection = { id: 'c1', kind: 'anthropic', label: 'Anthropic', baseUrl: '', apiKey: 'sk-test' };
  assert.equal(effectiveSettings(prefs, conn, 'claude-opus-5', 'default', true).fastMode, true);
  assert.equal(effectiveSettings(prefs, conn, 'claude-opus-5', 'default', false).fastMode, undefined);
});
