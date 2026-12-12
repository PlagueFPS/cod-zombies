# Repository Guardrails

## Checks & Toolchain

- Run linting and full checks via `vpr check`, `vpr lint`, and `vpr lint:fix` — **never** bare `vp check` or `vp lint`, which skip the `effect-tsgo --tsrs-lint` wrapper and fail on `effecttsgo/*` rules.
- Run TypeScript scripts with `vpx <file>` instead of adding `tsx` or `ts-node`.

## Guide Dates

- Do not edit `src/data/last-modified.json` by hand; `update-last-modified.yml` regenerates it from git history.
- When editing `.mdx` guides without changing what they say (formatting, component renames), put `[skip dates]` in **both** every commit subject and the PR title (squash merges keep only the PR title).
- Keep edits that change guide content in a separate PR without `[skip dates]`.

## UI Changes

- For any change that alters how the UI looks, capture before/after screenshots with `.agents/skills/ui-screenshots/SKILL.md` before filing or updating the PR, covering desktop + mobile widths and affected themes/states.
- For shared changes, capture a representative sample and list omitted pages.
- Include the screenshots in your reply and PR description (or list their file paths if upload is unavailable).
