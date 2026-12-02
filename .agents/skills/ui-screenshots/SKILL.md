---
name: ui-screenshots
description: Capture before and after screenshots of a UI change on the Call of Duty: Zombies Guides site, at desktop and mobile widths in light and dark themes, and pair the ones that differ. Use for any change that alters how the site looks, before filing or updating its PR, as AGENTS.md "UI Changes" requires.
---

# UI screenshots

AGENTS.md requires before and after screenshots for any change that alters how the UI looks. This skill takes them in one command.

## Run

From the repo root:

```bash
.agents/skills/ui-screenshots/scripts/ui-shots --base <PR base ref> \
  --page /bestiary/warden \
  --page "/main-quests/black-ops-7/kowakujo@article table"
```

- `--base` is the commit the PR merges into. For a PR on master, that is `origin/master`. For a stacked PR, it is the branch below it. If you leave it out, the script uses the merge base with `origin/master`.
- `--page <path>` captures the top of the page. `--page "<path>@<css selector>"` captures the first matching element instead, such as a table or a callout. Repeat `--page` for each shot.
- `--full` captures whole pages instead of the first screen.
- `--theme light|dark` and `--viewport desktop|mobile` limit the run to one theme or one width. By default, every page is captured in all four combinations: desktop 1440×900 and mobile 390×844, light and dark.
- `--out <dir>` sets the output folder. The default is `/tmp/codz-shots/<timestamp>`.

The run takes about 2 minutes. It prints a `changed=` path for each pair that differs and writes `index.md` in the output folder.

## How it works

- **Before** is the base ref. It is checked out in a temporary git worktree with its own `bun install`. Your checkout is never switched or stashed.
- **After** is this checkout as it is on disk, including uncommitted edits.
- Each side starts its dev server through its own copy of `verify-cod-zombies` (`codz-verify launch`, then `cleanup`). That harness only allows one server per checkout, and each checkout keeps its own Vite cache.
- The theme is set through `localStorage.theme` and the browser color scheme. React Scan and the TanStack Devtools button are removed before every shot.
- The script compares pixels. Identical pairs are listed in `index.md` and dropped. Each changed pair becomes one image, with Before on the left and After on the right.
- The temporary worktree and both servers are removed when the run ends, even if it fails.

## Pick pages

- Choose pages that show every surface the diff touches. Include a page the change should leave untouched, so an identical pair confirms it.
- For a token or shared-component change, sample one page of each kind: a guide, a listing, a detail page, and anything else the component appears on. Name the pages you skipped in the PR.
- Hover cards, tooltips, dialogs and the interactive map are not captured. Show those by hand if the change affects them.

## Read every changed pair

Open each image in `compare/` before you report. A pair that differs only by a one-shade shift you planned is fine. Anything you didn't intend, like a lost background or a color that disappears in one theme, is a bug to fix before filing.

Pixel noise such as animated images or timestamps can mark a pair as changed. Look at it before you call it a change.

## Report

Put the changed pairs in the PR description when you can upload images. Otherwise, list their absolute paths in your reply and show the most important ones inline. Say which theme, width and page each one shows.

## Troubleshooting

- `Refusing to start a second Vite server`: a dev server is already running in this checkout. Stop it, or run `codz-verify cleanup`.
- `has no .agents/skills/verify-cod-zombies/scripts/codz-verify`: the base predates the verify harness. Pick a newer base.
- A shot printed as `missing=`: the selector didn't match on that side. That can be the change itself, for example when an element was removed.
