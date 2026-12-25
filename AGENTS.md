# Repository Guardrails

## Checks & Toolchain

- Run linting and full checks via `vpr check`, `vpr lint`, and `vpr lint:fix` — **never** bare `vp check` or `vp lint`, which skip the `effect-tsgo --tsrs-lint` wrapper and fail on `effecttsgo/*` rules.
- Run TypeScript scripts with `vpx <file>` instead of adding `tsx` or `ts-node`.
- Run `vpr check` before any Playwright production build so lint or type fixes don't trigger redundant rebuilds.
- Name a unit test `*.browser.test.ts` only when it needs a real DOM; it runs in Chromium (`vp exec playwright install chromium`). Everything else runs in Node, with Effect UI's in-memory test host.
- Iterate on E2E tests against a running dev or preview server via `PLAYWRIGHT_BASE_URL` (or keep `vp preview` running on `:4173`, which `playwright.config.ts` reuses) and run `--project=chromium` while debugging, saving the full 3-browser production pass for final verification.
- A pull request's CI runs only the tests its changes can affect, and a push to master runs them all. `bun scripts/changed-tests.ts <base>` shows what a branch would run. It reads each spec's pages from the addresses written in it, so write them out in full.
- CI may take 5 minutes at most, full suite included. Make a slower one faster instead of raising `timeout-minutes`, and keep a run at 10 jobs, as many PRs run at once.

## Effect UI

- Read the matching guide in `node_modules/effect/ai-docs/src/90_ui/` before writing a component, query, or form.
- Stateful UI uses `Html.component`; stateless UI is a plain function taking `h` first (e.g. `Icon(h, Moon)`).
- Keep a component's model, messages, and update in its own file and drive tests through the component. Put state-independent facts (such as puzzle answers) in `src/data/` or `src/data/solvers/`.
- Where the Worker draws a page, `Component.lazy` may wake inside another request and fail in `workerd`; use `inOwnRequest` in `src/server/pages.ts` (a plain `import()` needs no such care).

## Guides & Dates

- Guides in `src/content/` use Markdown islands (`::Image{src="…"}`, `:Perk{id="…"}`); see `src/guides/vocabulary.ts` for the full list.
- Do not edit `src/data/last-modified.json` by hand; `update-last-modified.yml` regenerates it from git history.
- When editing guides without changing what they say (formatting, component renames), put `[skip dates]` in **both** every commit subject and the PR title (squash merges keep only the PR title). Keep content edits in a separate PR without `[skip dates]`.

## UI Changes

- For any change that alters how the UI looks, follow `.agents/skills/ui-screenshots/SKILL.md` before filing or updating the PR.
