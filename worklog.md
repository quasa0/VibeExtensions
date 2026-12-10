# Worklog

## 2026-12-10 Fast mode, Save button fix, and T3 Code inline thinking & working status (main)

Changed
- Save button fix: stopped late non-active port events (`note`, `status: idle`) from re-adding finished chats to `runningChats`, awaited `warnIfStorageLow` before posting `done`, decoupled `ArtifactPanel`'s Save button from `busy` (now uses a dedicated `saving` flag with `"Saving…"` feedback), and fixed CSS specificity on `.chat > .artifact .artifact-actions button.btn.primary:disabled`.
- Fast mode (`lib/fastmode.ts`): added per-chat + remembered `fastMode` across Anthropic frontier models (`speed: "fast"` + `anthropic-beta: fast-mode-2026-02-01`), ChatGPT/Codex subscription (`service_tier: "priority"`), and OpenAI API (`api.openai.com`, `service_tier: "priority"`), with automatic 400/422 fallback to standard speed if a model/tier rejects it. Added a T3-style `⚡ Fast` pill in the composer footer and a Fast mode switch in the model picker popover when supported.
- Inline thinking & working status (`Activity.tsx`, `activity.css`, `Chat.tsx`): moved thinking and live run status inline into `.messages` at the end of the transcript timeline instead of pinned above the composer. Replaced the cyan bottom `Show thinking` `<pre>` bar with T3 Code's collapsible inline thought block (`Thinking` shimmering while active, `Thought` once writing starts, muted UI prose with left border) and inline shimmering status (`Working`, `Thinking`, humanized tool verbs + elapsed timer + spinner).

Verification
- `npm run typecheck` clean, 1,322 unit tests pass (including `test/fastmode.test.ts` and WCAG contrast gate), full Playwright smoke suite passes across every flow, all 33 screenshots regenerated, production bundle built to `.output/chrome-mv3` (1.38 MB).

## 2026-12-09 Full UI coherence pass across Chat, Mods, Settings, and Dashboard (main)

Changed
- Header: chat switcher now has a visible chevron; action icons (`New chat`, `Mods`, `…`) stay grouped on the right instead of split by a truncated hostname (host moved to the empty state pill and the `…` menu); `Mods` icon replaced with a clean 2×2 grid and hidden on the Mods view itself.
- Transcript & draft: completed `propose_mod` tool rows right above their proposal card are suppressed to end the triple-stack; tool rows render human verbs (`Read page`, `Found elements`, `Checked styles`, etc.) via `humanToolRow`; draft drawer uses SVG chevron and download icons and stops repeating the mod name when editing an installed mod.
- Composer & model picker: element refs and compact 56×56 image thumbnails sit inside `.composer-box`; `Point at element` and `Attach image` are direct one-click icon buttons (removing `New chat` from the composer); standalone Thinking pill sits next to the model pill; unified monochrome selection styling, SVG checkmarks, and ghost footer buttons in the model picker.
- Mods, Settings, Dashboard: round pill toggle switches everywhere; Mods puts installed scripts first and tucks URL/file/Tampermonkey import behind `+ Import`, with slim rows and a `…` menu for Run once / Check for update / Delete; Settings trims prose essays, fixes outdated Theme help text, and tucks `Add provider` presets behind `+ Add provider` once configured; Dashboard fixes `1 chat archived` pluralization, removes the redundant Settings link, calms row actions, and aligns preview bubbles with the side panel.

Verification
- `npm run typecheck` clean, 1,318 unit tests pass (including contrast gate and new `humanToolRow` test), full Playwright smoke suite passes, all 33 screenshots regenerated and visually verified, production bundle built to `.output/chrome-mv3` (1.37 MB).

## 2026-12-09 More T3 Code chat UI: work-log rows, copy actions, empty state (main)

Changed
- Tool rows are 24px muted rows with a per-tool line icon (spinner while running, clock for a waiting `wait_for`, alert on error). The `.dot` classes stay on the glyph wrapper so the smoke selectors still work. Folded "N steps" rows use a list icon.
- Copy button under each user and assistant message, shown on hover or focus (always on touch). Messages sit in `.msg-row` wrappers; the `.msg` elements are unchanged. Items carry no timestamps, so there is no time label yet.
- Empty state: a title, a hint and four suggestion pills that fill the composer (nothing is sent).
- The transcript follows a reply only while the reader is at the bottom. Scrolling up shows a jump-to-latest button. Sending always returns to the bottom.
- The live "Working" label shimmers. The newest message eases in. Both respect reduced motion.
- Code blocks: 12px radius, no header fill.

Verification
- tsc clean, 1,317 unit tests pass, all smoke flows pass, screenshots regenerated and checked (dark and light), build 1.36 MB.
- Not checked: Safari popup layouts, the empty-state pills in a screenshot.

## 2026-12-07 Steering instead of queueing, T3 Code style chat UI (main)

Changed
- A message sent mid-run now steers: it aborts the model request (and waits), keeps the partial reply, skips tool calls not yet started (a finished `propose_mod` still lands), and goes with the very next request. If the model or thinking level was changed, the run ends and a new run starts on the new one.
- Header is one row (switcher, site, new chat, Mods, "…" with chat actions, Settings, Dashboard, theme). Model picker moved into a rounded composer. Draft panel is a one-line drawer on the composer. While a draft exists, the transcript's proposal card has no buttons. Tool runs of 3+ fold into "N steps". Icons are line icons.
- Theme values were read from the installed T3 Code (Nightly) app's compiled CSS. System font; Geist packages removed. `AGENTS.md` updated.
- Redirect: the user rejected the Vercel restyle as still confusing and asked to copy T3 Code more closely.

Decisions
- Control outlines are soft, as in T3, so button and input borders in views are below WCAG 3:1 non-text contrast. Text contrast is still enforced.
- The phone popup keeps its own layout; it gets the new tokens, icons and steering only.

Verification
- `tsc` clean, 1317 unit tests pass, all smoke flows pass (one `wait` flow failed once on a timing assertion and passed on rerun). Screenshots regenerated and checked.
- Not verified: Safari popup layouts, and steering against a live provider.

## 2026-12-05 Vercel visual system, Grok 426 fix (branch quasa0/vercel-design)

Changed
- Grok subscription sign-in: the proxy returned HTTP 426 ("Your Grok CLI version (0.2.101) is outdated, update to 1.0.13 or later"). Bumped `XAI_CLIENT_VERSION` in `lib/oauth.ts` to `1.0.13` and the two pins in `test/modellist.test.ts`. The label impersonates the Grok CLI. xAI can raise the floor again at any time.
- Applied the Vercel visual system (https://vercel.com/design.md) to the whole interface. Token names are unchanged, so components still read roles. `tokens.css` is regenerated: pure-black page, near-black panels, inverted primary (light on black, black on white), hairline borders, 3:1 control edges, blue only for focus, links and info, green/amber/red only for state.
- Fonts: Geist and Geist Mono from `@fontsource/geist` and `@fontsource/geist-mono` (new dependencies, bundled, no remote fetch). IBM Plex Mono, Jersey 10 and Pixelify are no longer imported. Body is 14px, and text below 12px was raised to 12px.
- Removed: all gradients except the select caret, glows, hard offset shadows, button press travel, the activity pulse, uppercase and letter-spacing on labels (kept only for the pairing code), coloured side rails (replaced by outlines, weight or nothing), the pink accent (now a neutral tone), the `▚▚▚` empty-state ornament, the three pixel brand-mark images in page headers, and the boxed dashboard header, stat tiles and status row. Badges are plain text. Top-bar utility buttons are ghost buttons.
- Visible copy: em dashes in UI strings replaced. Model-facing prompts and tool descriptions still contain em dashes on purpose (changing them is a behaviour change).
- `test/contrast.test.ts`: glow, shadow and brand-colour tests replaced with rules that fail on a glow or shadow token, a gradient, uppercase, tracking, a coloured rail, a pixel face, a remote font, a hued neutral, or a font weight outside 500 and 600. All WCAG pairings still pass, including 7:1 for body text.
- `scripts/screenshots.mjs`: the theme flow accepted only 6-digit hex and failed when Chromium serialised `#000000` as `#000`.
- Docs: `AGENTS.md` direction replaced. `docs/branding.md` and `docs/design.md` carry a superseded note and were not rewritten. `docs/screenshots/*` regenerated, except the hand-captured `hero-github.png`.

Decisions
- No Vercel logo, wordmark or authorship shell in the extension. This is a personal fork, and the system is applied as a design language only.
- The extension icon, `docs/banner.png` and store artwork are unchanged. They are a separate brand decision.
- Control borders stay at 3:1 against their surface (inputs and buttons need it). Panel and hairline borders are deliberately quiet and are not held to 3:1.

Verification
- `npx tsc --noEmit` clean. `npm test`: 1315 pass. `npm run smoke`: every flow passes, including tabbar widths and theme. `npm run screenshots` regenerated.
- Not verified: the Safari popup layout (`popup/mobile.css`) under the new type sizes, and live Grok sign-in with 1.0.13.

Runtime assumptions and blockers
- Playwright Chromium was installed into `~/Library/Caches/ms-playwright` for the smoke harness.
- Remaining Vercel-style work if wanted: the Mods screen still stacks outlined cards, and the icon is still the pixel mark.


## 2026-12-10 — Rebrand to VibeExtensions, monochrome logo, and README refresh

- **Logo:** Designed a black-and-white circular icon in Paper (`VibeExtensions — Logo`) matching fastclips' rounded corner viewfinder brackets with a bold solid black extension puzzle block and 4-point spark negative-space cutout. Exported transparent-corner RGBA PNGs across `16`, `32`, `48`, `96`, `128`, `256`, `512` into `public/icon/` plus `docs/logo.svg` and `docs/logo.png`.
- **Rebrand:** Updated extension manifest (`lib/manifest.ts`), HTML titles, Dashboard/Install/Consent/Settings/Share/Banner copy, and `package.json` to **VibeExtensions**. Kept internal storage keys, message protocol prefixes, and build flags intact so existing user data and mods are preserved. Removed `text-transform: lowercase` on wordmarks and modernized `lib/pageui.ts` floating install banner & share hints to monochrome.
- **Screenshots & Docs:** Regenerated all desktop screenshots (`01`–`17`, dark and light) and rewrote `README.md` and `docs/screenshots.md` for `quasa0/VibeExtensions`.
- **Checks:** `npm run typecheck` clean, `npm test` 1,322/1,322 pass, all screenshot & end-to-end flows (`dashboard`, `artifact`, `share`, `banner`, `updates`) pass, `npm run build` clean (1.39 MB).


## 2026-12-10 — Chrome puzzle + 2-star logo, ChatGPT 0.175.0 model list, and default-on network inspection

- **Logo:** Replaced corner-bracket logo with a standalone cobalt-indigo Chrome Extensions puzzle piece with two golden 4-point sparkles inside (`docs/logo.svg`, `docs/logo.png`, `public/icon/{16,32,48,96,128,256,512}.png`).
- **ChatGPT subscription model list:** Bumped `CHATGPT_CLIENT_VERSION` in `lib/modellist.ts` from `0.155.1` to `0.175.0` (matching current `openai/codex` `rust-v0.175.0`) and refreshed `FALLBACK_MODELS.chatgpt` so newer models (`gpt-6.2-sol`, `gpt-6.2-astra`, `gpt-6.1-terra`, `gpt-6.1-sol`) are no longer filtered out by `minimal_client_version`.
- **Default-on current-tab network & page-world inspection:**
  - Added `lib/netcap.ts` + `entrypoints/netcap.content.ts` (`world: 'MAIN'`, `runAt: 'document_start'`) to buffer recent `fetch`/`XHR` text/JSON responses in-page on the current tab (skipping binary/media, redacting cookies/auth/tokens/keys, never sending bodies until requested).
  - Added `list_network_requests`, `get_network_response` (paginated + substring snippet search), and `run_script(world?: 'isolated' | 'main')` in `lib/agent/tools.ts`, `lib/agent/loop.ts`, `lib/agent/prompt.ts`, `lib/transcript.ts`, and `entrypoints/background.ts`.
  - Updated `SYSTEM_PROMPT` to clearly distinguish inspection-only capabilities from what saved isolated-world userscripts can read on every visit.
- **Checks:** `npm run typecheck` clean, `npm test` 1,328/1,328 pass (including 6 new `test/netcap.test.ts` tests), real Chromium end-to-end `netcap` capture & redaction test passed, `npm run build` clean (1.41 MB).


## 2026-12-10 — Per-site opt-in network capture & isolated-world storage

- Switched network capture from always-on static content script to **per-site opt-in** using WXT `registration: 'runtime'` + dynamic `chrome.scripting.registerContentScripts` only for explicitly enabled hostnames (`*://<host>/*`), leaving `fetch`/`XHR` completely untouched on every other website.
- Moved the captured ring buffer out of `MAIN` world into a runtime-registered isolated-world store (`entrypoints/netcap-store.content.ts`) so page scripts / XSS cannot read historical responses, and excluded `text/event-stream` SSE streams from body cloning.
- Added a **Network capture** On/Off toggle in the side panel `…` menu (`App.tsx`) and an enabled-sites list with Remove buttons in **Settings** (`SettingsView.tsx`).
- Verified: `npm run typecheck` clean, `npm test` 1,329/1,329 pass, real Chromium E2E test verified default-OFF `[native code]`, per-site ON isolated capture + SSE skip + `Set-Cookie` redaction, and OFF restoration; `npm run build` clean (1.42 MB).
