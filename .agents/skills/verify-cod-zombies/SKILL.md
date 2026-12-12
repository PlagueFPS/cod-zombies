---
name: verify-cod-zombies
description: Launch and drive the Call of Duty: Zombies Guides website (Vite web UI) to prove a user-facing guide, map, bestiary, or relic flow. Use when a change touches routes, listings, search, filters, or interactive maps and needs evidence from the running app.
---

# Verify Call of Duty: Zombies Guides

Harness: `.agents/skills/verify-cod-zombies/scripts/codz-verify` (implemented in `codz-verify.ts`). If Playwright Chromium is missing, install with `bunx playwright install --with-deps chromium`.

## Workflow

```bash
.agents/skills/verify-cod-zombies/scripts/codz-verify launch
.agents/skills/verify-cod-zombies/scripts/codz-verify doctor
.agents/skills/verify-cod-zombies/scripts/codz-verify drive <main-quests|side-quests|relics|bestiary|maps>
.agents/skills/verify-cod-zombies/scripts/codz-verify cleanup
```

- Run `doctor` before every `drive` (exit code 1 means do not drive).
- Set `VERIFY_RUN_ID` to pin a run id across commands, and `VERIFY_EVIDENCE_DIR` to override `/tmp/codz-verify-evidence`. Repeat drives preserve prior evidence in `attempt-*` subdirectories; `cleanup` keeps evidence intact.
- Always run `cleanup` when done (and before retrying after a timed-out launch). Never kill processes by name.

## Guardrails

- One Vite dev server per checkout; never attach to a server this run did not start.
- `launch` sets `E2E_MOCK_EMAIL=success`, so newsletter subscribe/unsubscribe forms return fake success without calling Resend — never claim mail was delivered.
- Never run `vpr broadcast` with `--send` during verification.
- Each `drive <feature>` samples representative flows (see `codz-verify.ts`); do not report unexercised entry points, filters, or pages as verified.
