<p align="center">
  <img src="docs/logo.png" alt="VibeExtensions logo" width="92" />
</p>

<h1 align="center">VibeExtensions</h1>

<p align="center">
  <strong>Vibe-code browser extensions &amp; userscripts in place.</strong><br />
  An open-source side-panel extension that lets you customize any website by chatting with the LLM of your choice.
</p>

<p align="center">
  <a href="#install">Install</a> ·
  <a href="#screenshots">Screenshots</a> ·
  <a href="#features">Features</a> ·
  <a href="docs/screenshots.md">Full Gallery</a> ·
  <a href="#privacy">Privacy</a>
</p>

---

Open the side panel on any page, describe what you want changed, and **VibeExtensions** inspects the live DOM, writes a userscript, tests it in place, and gives you **Try** and **Save** buttons. Saved mods run automatically on every matching page load. Export them as standard `.user.js` files, share to GitHub Gist or Greasy Fork, install outside userscripts with a permission preview, or [migrate your Tampermonkey library in one file](docs/guide.md#migrating-from-tampermonkey).

<table>
  <tr>
    <td width="50%" valign="top">
      <img src="docs/screenshots/01-chat-proposal.png" alt="VibeExtensions side panel in dark mode showing humanized tool rows, a proposed mod card, a single-line draft bar with Try and Save, and a rounded composer." />
      <sub><b>Chat in place (dark).</b> Humanized tool log, inline proposal card, compact draft bar, and a clean composer.</sub>
    </td>
    <td width="50%" valign="top">
      <img src="docs/screenshots/01-chat-proposal-light.png" alt="VibeExtensions side panel in light mode." />
      <sub><b>Light and dark.</b> Follows your OS theme automatically, with a one-click cycle between Dark, Light, and System.</sub>
    </td>
  </tr>
</table>

## Features

- **Real page &amp; per-site network inspection** — Reads a pruned DOM, queries elements, inspects computed styles, supports per-site opt-in `fetch`/`XHR` JSON capture (off by default; toggle per website in `…`, with sensitive headers redacted, SSE streams skipped, and isolated-world storage), inspects page-world JS state, captures tab screenshots, and tests scripts live before proposing a mod you can **Try** and **Save**.
- **Instant steering, never queued** — Sending a message while the model is still replying interrupts the current turn and steers immediately, keeping the partial reply intact.
- **Inline thinking &amp; work log** — Reasoning traces sit cleanly inline inside the transcript (collapsible) alongside compact tool rows and a live working status line.
- **Fast mode &amp; Thinking controls** — Toggle **Fast** mode on supported Anthropic, OpenAI, and ChatGPT/Codex models (with automatic fallback), and adjust reasoning effort per chat right from the composer.
- **Any provider, API key or subscription** — Anthropic, OpenAI, xAI, OpenRouter, any OpenAI-compatible local server (Ollama, LM Studio, vLLM, mlx_lm), plus optional ChatGPT and SuperGrok sign-in. Switch models mid-conversation.
- **Point at elements &amp; attach images** — One-click element picker drops an `@selector` chip straight into the composer; paste or drop mockups and screenshots directly.
- **Drafts with versions &amp; diffs** — Every revision stacks into a single draft bar with version switching, line-by-line diffs, and undoable rollback.
- **Edit any installed mod in chat** — Open any saved or imported userscript back into chat and update it in place with stored `GM_*` values intact.
- **Standard `.user.js` &amp; Tampermonkey migration** — Plain `==UserScript==` format with `GM_*` compatibility, `@require`, `@resource`, `@connect`, Gist/Greasy Fork sharing, and one-file backup import.
- **Full-tab Dashboard &amp; Safari support** — Search every chat and mod across every site in a full tab, or build for Safari on macOS, iPhone, and iPad.

## Screenshots

<table>
  <tr>
    <td width="50%" valign="top">
      <img src="docs/screenshots/02-chat-refs.png" alt="The composer holding an @img.mw-file-element chip produced by the one-click element picker." />
      <sub><b>Point at an element.</b> Click the target icon in the composer and click anything on the page to drop an <code>@reference</code> chip into your prompt.</sub>
    </td>
    <td width="50%" valign="top">
      <img src="docs/screenshots/12-model-picker.png" alt="The model picker open from the composer footer, listing models grouped by connected provider." />
      <sub><b>Switch models mid-chat.</b> Filter across all connected providers, set Thinking effort, and toggle Fast mode where supported.</sub>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <img src="docs/screenshots/10-artifact-diff.png" alt="The draft bar expanded to show version chips and a line-by-line diff against the previous version." />
      <sub><b>Versions &amp; line diffs.</b> Expand the draft bar above the composer to inspect code, compare revisions, or roll back.</sub>
    </td>
    <td width="50%" valign="top">
      <img src="docs/screenshots/03-mods.png" alt="The Mods view listing saved mods split by current site and other sites, with toggle switches and an Import button." />
      <sub><b>Mods.</b> Installed scripts split by current site vs. others, with quick toggles, Edit in chat, export, and <code>+ Import</code>.</sub>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <img src="docs/screenshots/04-settings.png" alt="Settings showing connected providers, context budget, theme, and privacy controls." />
      <sub><b>Settings.</b> Connect multiple API-key, local, or subscription providers and tune context budget, theme, and update checks.</sub>
    </td>
    <td width="50%" valign="top">
      <img src="docs/screenshots/07-dashboard.png" alt="The full-tab Dashboard showing overview stats, chats grouped by site, and a transcript preview." />
      <sub><b>Dashboard.</b> Every chat and every mod across every site in a full tab, with search, preview, bulk actions, and source editing.</sub>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <img src="docs/screenshots/05-install.png" alt="The install preview page for an external .user.js script showing match patterns, GM permissions, and required libraries." />
      <sub><b>Safe external installs.</b> Opening a <code>.user.js</code> link previews matches, <code>GM_*</code> permissions, and <code>@require</code> libraries before anything saves.</sub>
    </td>
    <td width="50%" valign="top">
      <img src="docs/screenshots/13-markdown.png" alt="Markdown rendering in chat with fenced code blocks, copy buttons, tables, lists, and blockquotes." />
      <sub><b>Rich markdown transcripts.</b> Sanitized lists, tables, blockquotes, and code blocks with one-click copy.</sub>
    </td>
  </tr>
</table>

See every screen in both themes, export/share flows, and mobile captures in **[docs/screenshots.md](docs/screenshots.md)**.

## Install

Requires **Node 22+** and a **Chromium 135+** browser (Chrome, Helium, Brave, Arc, Edge, etc.).

```sh
git clone https://github.com/quasa0/VibeExtensions.git
cd VibeExtensions
npm install
npm run build
```

Then load the built extension:

1. Open `chrome://extensions` (or `helium://extensions`), turn on **Developer mode** (top right), click **Load unpacked**, and select `.output/chrome-mv3`.
2. Open **Details** on **VibeExtensions** and turn on **Allow User Scripts**. Chromium requires this toggle for any extension that executes user scripts.
3. Click the **VibeExtensions** icon in your toolbar to open the side panel, go to **Settings** (via `… → Settings`), and add a provider (API key, local server URL, or subscription sign-in).

> **Safari (macOS, iOS, iPadOS):** Run `node scripts/safari-xcode.mjs doctor` to check your Xcode setup. See **[docs/safari.md](docs/safari.md)** for full Safari build instructions and platform notes.

## Development &amp; Tests

```sh
npm run typecheck      # TypeScript check
npm test               # 1,300+ unit & design-contrast tests
npm run smoke          # Playwright end-to-end browser smoke flows
npm run screenshots    # Regenerate side-panel & dashboard screenshots
npm run build          # Production Chromium MV3 bundle (.output/chrome-mv3)
```

## Docs

- **[docs/guide.md](docs/guide.md)** — Providers, models, thinking, editing mods, Tampermonkey migration, images, and dashboard.
- **[docs/gm-api.md](docs/gm-api.md)** — `GM_*` API compatibility, `@connect`, and execution worlds.
- **[docs/architecture.md](docs/architecture.md)** — Agent loop, drafts, compaction, storage, and security model.
- **[docs/safari.md](docs/safari.md)** — Safari macOS / iOS / iPadOS build and limitations.
- **[docs/screenshots.md](docs/screenshots.md)** — Full screenshot gallery.

## Privacy

VibeExtensions has **no server, no account, and no telemetry**. When you chat on a page, your message, page URL/title, pruned HTML, inspected elements, attached images, and requested screenshots are sent **directly from your browser to the LLM provider you selected for that chat, and nowhere else**. Point it at a local model (Ollama, LM Studio) and nothing leaves your machine.

API keys, OAuth tokens, saved mods, `GM_*` stores, and chat history stay in your browser's local extension storage. Close the side panel on sensitive pages (webmail, banking, medical) you prefer not to share with an external LLM. Full details in [PRIVACY.md](PRIVACY.md).

## Credits &amp; License

Forked from [kballenegger/usermods](https://github.com/kballenegger/usermods) and redesigned &amp; extended as **VibeExtensions**.

**MIT License** — see [LICENSE](LICENSE).
