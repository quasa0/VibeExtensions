// Fast mode per chat, mapped onto each provider's own speed / service-tier knob.
//
// Like lib/thinking.ts, this module is pure and has no I/O or DOM imports, so the capability
// table and request-field mapping are unit tested directly under node.
//
// Wire formats:
//   - Anthropic Messages API: top-level `speed: "fast"` + `anthropic-beta: fast-mode-2026-02-01`
//     (frontier Claude 4.6 / 5.x models).
//   - OpenAI Responses API (ChatGPT / Codex subscription): top-level `service_tier: "priority"`.
//   - OpenAI Chat Completions API (api.openai.com): top-level `service_tier: "priority"`.
//   - xAI / Grok: uses explicit `-fast` model IDs in the model picker, not a request knob.
//   - Local / custom OpenAI-compatible servers: hidden unless pointing at api.openai.com.
import type { ProviderKind } from './types';

export type FastModeStyle = 'anthropic-speed' | 'responses-priority' | 'chat-priority' | 'none';

export interface FastModeInput {
  kind: ProviderKind;
  model: string;
  /** Connection base URL. Only consulted for 'openai-compatible'. */
  baseUrl?: string;
}

export interface FastModeWire {
  body: Record<string, unknown>;
  headers?: Record<string, string>;
}

/** Anthropic beta header for preview Fast Mode models; GA models accept or ignore it. */
export const ANTHROPIC_FAST_BETA = 'fast-mode-2026-02-01';

/** Frontier Anthropic models that support Messages API Fast Mode (`speed: "fast"`). */
const ANTHROPIC_FAST_MODEL = /(opus-5|sonnet-5|fable-5|mythos-5|mythos-preview|opus-4-[678]|sonnet-4-6)/i;

/** OpenAI API models eligible for priority / fast processing (`service_tier: "priority"`). */
const OPENAI_FAST_MODEL = /(^|[/:-])(gpt-[456789]|o[1-9]|codex)/i;

/** Whether a baseUrl targets OpenAI's hosted API (or is blank, which defaults to api.openai.com). */
export function isOpenAiApiHost(baseUrl?: string): boolean {
  const raw = (baseUrl ?? '').trim();
  if (!raw) return true;
  try {
    return new URL(raw).hostname.toLowerCase() === 'api.openai.com';
  } catch {
    return false;
  }
}

/** Resolve any stored value to a clean boolean (default false). */
export function resolveFastMode(value: unknown): boolean {
  return value === true;
}

/** Which wire mechanism this provider+model supports for Fast mode, if any. */
export function fastModeStyle({ kind, model, baseUrl }: FastModeInput): FastModeStyle {
  const m = (model || '').trim();
  switch (kind) {
    case 'anthropic':
      return ANTHROPIC_FAST_MODEL.test(m) ? 'anthropic-speed' : 'none';
    case 'chatgpt':
      return m ? 'responses-priority' : 'none';
    case 'openai-compatible':
      return isOpenAiApiHost(baseUrl) && OPENAI_FAST_MODEL.test(m) ? 'chat-priority' : 'none';
    case 'xai':
      return 'none';
  }
}

/** Whether the UI should offer a Fast mode toggle for this provider+model. */
export function supportsFastMode(input: FastModeInput): boolean {
  return fastModeStyle(input) !== 'none';
}

/** Request body fields and optional headers for Fast mode. Disabled or unsupported sends nothing. */
export function applyFastMode(enabled: boolean, input: FastModeInput): FastModeWire {
  if (!enabled) return { body: {} };
  switch (fastModeStyle(input)) {
    case 'anthropic-speed':
      return { body: { speed: 'fast' }, headers: { 'anthropic-beta': ANTHROPIC_FAST_BETA } };
    case 'responses-priority':
    case 'chat-priority':
      return { body: { service_tier: 'priority' } };
    case 'none':
      return { body: {} };
  }
}

/**
 * Whether a 400/422 rejection looks like the backend refusing the fast-mode parameter
 * (`speed`, `service_tier`, or `fast-mode` beta), so an adapter can retry cleanly on standard speed.
 */
export function isFastModeRejection(status: number, body: string): boolean {
  if (status !== 400 && status !== 422) return false;
  return /\b(service_tier|fast[-_ ]?mode|priority)\b|["'`]speed["'`]|\bspeed\b.*(invalid|unknown|unsupported|not supported|unrecognized|not allowed)/i.test(body);
}
