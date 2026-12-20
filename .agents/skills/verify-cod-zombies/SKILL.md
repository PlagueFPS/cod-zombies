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
- `/privacy-policy`.

Content is compiled into the repo. There is no database to seed and no login.

Harness: `.agents/skills/verify-cod-zombies/scripts/codz-verify` (implemented in `codz-verify.ts`). If Playwright Chromium is missing, install with `bunx playwright install --with-deps chromium`.

Read [features/README.md](features/README.md) before driving. A drive of one feature does not cover the other feature files.

## Launch

From the repo root:

```bash
.agents/skills/verify-cod-zombies/scripts/codz-verify launch
```

That starts `bun run dev -- --host 127.0.0.1 --port <free port in 4180-4279>` with dummy Linear and Resend env, plus `E2E_MOCK_EMAIL=success`. It writes `/tmp/codz-verify/<runId>/meta.json`.

Ready means `GET /` returns HTTP 200 and the HTML contains `Call of Duty: Zombies Guides`. The command prints `ready=yes`, `runId`, `baseUrl`, `pid`, and `git`. Cold start can take up to 120 seconds. A launch that times out leaves its server and run state in place, so run cleanup before launching again.

Set `VERIFY_RUN_ID` before launch when you need a chosen id. Later commands read `VERIFY_RUN_ID`, or the newest run this checkout recorded. They refuse a run that another worktree recorded.

One checkout can run one Vite dev server. Launch refuses when this checkout already has a live verification run, or when another process has this repo as its cwd and `vite` or ` dev` in its command line. Do not attach the harness to a server this run did not start.

## Doctor

```bash
.agents/skills/verify-cod-zombies/scripts/codz-verify doctor
```

Read-only. It passes only when the recorded pid is alive, that process tree owns the listen socket, `GET /` is HTTP 200 with title `Call of Duty: Zombies Guides`, git matches the revision recorded at launch, main-quest catalog invariants hold, and internal MDX links resolve.

Run doctor before every drive. Exit code 1 means do not drive.

## Drive

```bash
.agents/skills/verify-cod-zombies/scripts/codz-verify drive main-quests
.agents/skills/verify-cod-zombies/scripts/codz-verify drive side-quests
.agents/skills/verify-cod-zombies/scripts/codz-verify drive relics
.agents/skills/verify-cod-zombies/scripts/codz-verify drive bestiary
.agents/skills/verify-cod-zombies/scripts/codz-verify drive maps
```

`drive <feature>` opens Playwright Chromium at 1280×900 against this run's `baseUrl`. Listing cards have no `aria-label`; the drive finds a card by its title inside `article`. Filter comboboxes are named `Filter: …`. Home has a heading with the same name as each listing, so a listing counts as open only after the home heading `Unlock the Secrets of …` is gone.

Each drive samples representative flows (see the matching feature file and `codz-verify.ts`). Do not report unexercised entry points, filters, or pages as verified.

## Evidence

Proof goes to `/tmp/codz-verify-evidence/<runId>/<feature>/`. Override the parent with `VERIFY_EVIDENCE_DIR`. A repeat drive writes a new `attempt-*` subdirectory and keeps earlier proof.

Each drive writes `steps.log` plus PNG screenshots and Playwright ARIA snapshots. `cleanup` keeps that directory.

## Cleanup

```bash
.agents/skills/verify-cod-zombies/scripts/codz-verify cleanup
```

Stops the process group recorded for this run, or for every run of this checkout when `VERIFY_RUN_ID` is unset. It prints `evidenceKept=` and keeps screenshots and `steps.log`. Confirm those files are still there after cleanup.

Do not kill processes by name. Always run cleanup when done, and before retrying after a timed-out launch.

## Guardrails

- One Vite dev server per checkout; never attach to a server this run did not start.
- `launch` sets `E2E_MOCK_EMAIL=success`, so newsletter subscribe/unsubscribe forms return fake success without calling Resend — never claim mail was delivered.
- Never run `vpr broadcast` with `--send` during verification.
- Set `VERIFY_RUN_ID` to pin a run id across commands. Repeat drives preserve prior evidence in `attempt-*` subdirectories.
