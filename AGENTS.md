# Project instructions

## Interface design: after T3 Code

The side panel follows T3 Code's default theme and chat layout (applied 2026-12-07, replacing the Vercel system). One header row: chat switcher, site, new chat, Mods, "…" menu. One rounded composer holding the text box, the "+" menu, the model picker and the send button. The draft is a one-line drawer on the composer and owns Try, Save and Export. System font, black canvas, one blue for the primary action, two shadows (`--shadow-composer`, `--shadow-pop`), no gradients or glows. Chrome-level styles are in `entrypoints/sidepanel/shell.css`, tokens in `tokens.css`, and `test/contrast.test.ts` enforces them. Do not add T3's name or branding.

Never queue a chat message. A message sent during a run steers it immediately (`lib/agent/loop.ts`, `steer`).

## Every change goes through a pull request

Every change to this repo lands through a PR against `main`. That covers code, docs, store metadata and scripts. Never push to `main` directly.

Agent work reached `origin/main` without a PR twice, on 2026-11-02 and 2026-11-09. A branch created from `origin/main` tracks `main`, and `~/.gitconfig` sets `push.default=tracking`, so a plain `git push` or `git push -u origin <branch>` from that branch updates `main`.

1. Create the branch without tracking `main`: `git switch --no-track -c <branch> origin/main` (or `git checkout --no-track -b <branch> origin/main`).
2. Before pushing, run `git rev-parse --abbrev-ref @{upstream}`. It must not print `origin/main`. On a new branch it should fail with "no upstream configured".
3. Push with an explicit refspec: `git push -u origin HEAD:refs/heads/<branch>`.
4. Open the PR with `gh pr create`.

Workflow and subagent briefs for this repo must repeat these steps.
