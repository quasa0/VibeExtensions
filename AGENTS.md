# Project instructions

## Interface design: the Vercel visual system

The interface follows the Vercel visual system (https://vercel.com/design.md), applied on 2026-12-05. It supersedes the BBS Underground and Volt OS UI direction. Monochrome first. Geist and Geist Mono, bundled from `@fontsource`. No gradients, glows, shadows, pixel type, tracked uppercase labels or coloured side rails. Colour appears only for state, action and data, and always with a word or a shape. `entrypoints/sidepanel/tokens.css` holds the tokens, and `test/contrast.test.ts` enforces the contrast ratios and these bans. Read [docs/branding.md](docs/branding.md) for what still stands from the old brand: the icon and the banner artwork are unchanged.

Do not put the Vercel logo, wordmark or authorship shell in the extension. The system is applied as a design language only.

## Every change goes through a pull request

Every change to this repo lands through a PR against `main`. That covers code, docs, store metadata and scripts. Never push to `main` directly.

Agent work reached `origin/main` without a PR twice, on 2026-11-02 and 2026-11-09. A branch created from `origin/main` tracks `main`, and `~/.gitconfig` sets `push.default=tracking`, so a plain `git push` or `git push -u origin <branch>` from that branch updates `main`.

1. Create the branch without tracking `main`: `git switch --no-track -c <branch> origin/main` (or `git checkout --no-track -b <branch> origin/main`).
2. Before pushing, run `git rev-parse --abbrev-ref @{upstream}`. It must not print `origin/main`. On a new branch it should fail with "no upstream configured".
3. Push with an explicit refspec: `git push -u origin HEAD:refs/heads/<branch>`.
4. Open the PR with `gh pr create`.

Workflow and subagent briefs for this repo must repeat these steps.
