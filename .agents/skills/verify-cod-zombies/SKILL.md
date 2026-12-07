---
name: verify-cod-zombies
description: Launch and drive the Call of Duty: Zombies Guides website (Vite web UI) to prove a user-facing guide, map, bestiary, or relic flow. Use when a change touches routes, listings, search, filters, or interactive maps and needs evidence from the running app.
---

# Verify Call of Duty: Zombies Guides

Primary surface: the website. A user reads main-quest, side-quest, and cursed-relic guides, filters those listings, opens the bestiary, and uses interactive maps. Search, the header, and the home page are how they get there.

Other surfaces, not driven by this skill:

- Newsletter subscribe and unsubscribe forms (`/` and `/newsletter/unsubscribe/`). Launch sets `E2E_MOCK_EMAIL=success`, so those forms return a fake success and do not call Resend. A cleared email field is not proof that mail was sent.
- React Email preview via `bun run email` (port chosen by the `email` CLI, separate from the site).
- Newsletter broadcasts (`bun run broadcast -- content|feature|policy`). Adding `--send` delivers real email. Do not run it with `--send` for verification.

Content is compiled into the repo. There is no database to seed and no login.

## Launch

Install the checkout's dependencies with `bun install --frozen-lockfile`. Install the browser and its Linux libraries with `bunx playwright install --with-deps chromium`. The library installation can require sudo.

From the repo root:

```bash
.agents/skills/verify-cod-zombies/scripts/codz-verify launch
```

That starts `bun run dev -- --host 127.0.0.1 --port <free port in 4180-4279>` with the same dummy Linear and Resend env as `playwright.config.ts`, plus `E2E_MOCK_EMAIL=success`. It writes `/tmp/codz-verify/<runId>/meta.json`.

Ready means `GET /` returns HTTP 200 and the HTML contains `Call of Duty: Zombies Guides`. The command prints `ready=yes`, `runId`, `baseUrl`, `pid`, and `git`. Cold start can take up to 120 seconds. A launch that times out leaves its server and run state in place, so run cleanup before launching again.

Set `VERIFY_RUN_ID` before launch when you need a chosen id. Later commands read `VERIFY_RUN_ID`, or the newest run this checkout recorded. They refuse a run that another worktree recorded.

One checkout can run one Vite dev server. Launch refuses when this checkout already has a live verification run, or when a process outside its own callers has this repo as its cwd and `vite` or ` dev` in its command line (including a normal `bun run dev` on port 3000 and Playwright's server on port 4173). Other worktrees can each run their own server. Do not attach the harness to a server this run did not start.

## Doctor

```bash
.agents/skills/verify-cod-zombies/scripts/codz-verify doctor
```

Read-only. It passes only when all of these are true:

- `meta.json` exists for this run, belongs to this checkout, and `pid` is alive
- that process tree owns the listen socket for `baseUrl`
- `GET /` is HTTP 200, the title contains `Call of Duty: Zombies Guides`, and `git` is the revision recorded at launch
- main-quest difficulty and time-range invariants hold, and internal MDX links resolve to routes and heading anchors

Run doctor before every drive, and again whenever a page looks stale or the port is unexpected. Exit code 1 means do not drive.

## Drive

Harness: `codz-verify drive <feature>` opens Playwright's headless Chromium (`channel: "chromium"`, sandbox off) at a 1280×900 viewport against this run's `baseUrl`. It waits for header hydration before navigation. Listing filters use the combobox whose name is the placeholder (`Filter: …`) and `[data-slot="combobox-item"]`. The drive waits until that input is hydrated before the click. Home has a heading with the same name as each listing, so a listing counts as open only after the home heading `Unlock the Secrets of …` is gone. The main-quest page control waits the same way: the `Next` button is in the server HTML, and the drive clicks it only after React has attached. Sort menus and map layer menus use `data-slot="select-trigger"` and `data-slot="select-item"`, the same handles as `tests/e2e/helpers/ui.ts`.

```bash
.agents/skills/verify-cod-zombies/scripts/codz-verify drive main-quests
.agents/skills/verify-cod-zombies/scripts/codz-verify drive side-quests
.agents/skills/verify-cod-zombies/scripts/codz-verify drive relics
.agents/skills/verify-cod-zombies/scripts/codz-verify drive bestiary
.agents/skills/verify-cod-zombies/scripts/codz-verify drive maps
```

Read [features/README.md](features/README.md) first. A drive of one feature does not cover the other feature files.

The main-quest drive also proves pagination, table-of-contents navigation, expanded carousel selection, standalone image expansion, the Beast from Beyond disk tool, and the Frozen Dawn pillar solver. The bestiary drive also checks weaknesses that differ by game. Shared guide controls use the same components on side quests and relics. The map drive checks loaded images and rendered markers, then saves a setting and checks it after reload. These recipes sample each feature; they do not exercise every filter, guide, tooltip, or entry point.

Desktop header links (`Go to Main Quests page`, and the same pattern for Side Quests, Relics, Bestiary, and Maps) are hidden below the `lg` breakpoint. The mobile path is the `Toggle Nav` button, then the menu button `Navigate to <title> page`. That menu item is an anchor with `role="button"`, so it is not a link. The search control's accessible name is `Search Ctrl+K`, so match it with `/^Search/`. The URL changes before the previous page unmounts, so neither the URL nor a heading that both pages share proves the new page. After a search from home, the drive waits until the home heading is gone, because the home Interactive Maps preview includes an `h3` named `Totenreich`. After a search from a guide or detail page, it waits for content that only the result has.

The address bar also changes before a listing's grid does. Filter chips, the sort trigger, and the current page come from search params, so they appear even when the list is unfiltered. The drive checks which cards are listed before it accepts a filter, sort, or page change.

## Evidence

Proof goes to `/tmp/codz-verify-evidence/<runId>/<feature>/`. Override the parent with `VERIFY_EVIDENCE_DIR`. The run id is still appended. A repeat drive writes a new `attempt-*` subdirectory beneath the feature directory and keeps earlier proof. Use the printed `evidence=` path for that attempt.

Each drive writes `steps.log` (action, then resulting URL or title) plus PNG screenshots and Playwright ARIA snapshots. The header logo alt text is `Call of Duty: Zombies Guides Logo`; a shot that does not show the header is not identity proof.

`bun run dev` also mounts React Scan and TanStack Devtools. Before each screenshot and ARIA snapshot the harness removes `[data-react-scan]`, `#react-scan-toolbar-root`, `#react-scan-root`, and fixed canvases, and hides the `Open TanStack Devtools` button. Screenshots finish running transitions first. The harness also pre-sets `localStorage["react-scan-options"]` to `enabled: false`. Those nodes are dev chrome, not the guide.

Standards:

- Use the real click path in the feature file. Do not call loaders, set search params from a unit test, or hit a test-only route.
- Capture the screen before the action and the screen after the URL, heading, or marker control changes.
- Listing filters and map marker toggles prove themselves through the address bar (`game`, `type`, `sort`, `exclude`, `layer`) and the visible chip or button, plus the cards, markers, or layer image that result.
- Guides are static pages. The side effect to check is the guide URL and its heading, not a database row.
- `E2E_MOCK_EMAIL=success` skips Resend. Do not claim an email was delivered. Page HTML also requests `pagead2.googlesyndication.com`; that request is the ads script on every page, not the feature under test.
- There is no dry-run mode. The dev server is the app.

## Cleanup

```bash
.agents/skills/verify-cod-zombies/scripts/codz-verify cleanup
```

Sends `SIGTERM` to the process group recorded for this run, or for every run of this checkout when `VERIFY_RUN_ID` is unset. It waits up to 15 seconds for the group to exit, then deletes `/tmp/codz-verify/<runId>`. `stopped=` means the port is free. If a process is still stopping, cleanup exits with code 1 and keeps the run state so you can run it again. It prints `evidenceKept=` for each run and keeps that directory, including any `VERIFY_EVIDENCE_DIR` override. Confirm the screenshots and `steps.log` are still there after cleanup.

Do not kill processes by name. If the pid is already gone, cleanup only removes that run's state directory.

## Helpers

Both files live in `.agents/skills/verify-cod-zombies/scripts/`. Invoke the bash wrapper so `bun` is on `PATH`:

```bash
.agents/skills/verify-cod-zombies/scripts/codz-verify launch
.agents/skills/verify-cod-zombies/scripts/codz-verify doctor
.agents/skills/verify-cod-zombies/scripts/codz-verify drive main-quests
.agents/skills/verify-cod-zombies/scripts/codz-verify cleanup
```

`codz-verify.ts` is the implementation. Arguments are `launch`, `doctor`, `drive <feature>`, and `cleanup`.
