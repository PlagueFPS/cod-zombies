# Repository Guardrails

## Checks & Toolchain

- Run linting and full checks via `vpr check`, `vpr lint`, and `vpr lint:fix` — **never** bare `vp check` or `vp lint`, which skip the `effect-tsgo --tsrs-lint` wrapper and fail on `effecttsgo/*` rules.
- Run TypeScript scripts with `vpx <file>` instead of adding `tsx` or `ts-node`.

## Effect UI

- The site is one Effect UI app. Read the matching guide in `node_modules/effect/ai-docs/src/90_ui/` before writing a component, a query or a form.
- `src/App.ts` maps each route of `src/routes.ts` to its page in `src/pages`, and every page loads on demand. `src/server` answers requests: `pages.ts` the pages, with the status and headers of each, and the rest what isn't a page.
- A guide or a map loads through a query, `GuideQuery` or `MapConfigQuery`. The page's state holds only its id, so `loadPage` loads it again before the browser takes over.
- A component with state is an `Html.component`. Everything else is a plain function that takes `h` first, such as `Icon(h, Moon)`.
- A component's model, messages and update live in its own file, and tests drive them through the component. Facts that don't depend on its state, such as a puzzle's answers, go in `src/data`.
- Pages are prerendered. Where the Worker draws one, `Component.lazy` may wake it inside another request, and the Workers runtime refuses a response made there. See `inOwnRequest` in `src/server/pages.ts`. A plain `import()` needs no such care.

## Guides

- Guides are Markdown in `src/content`. What Markdown can't say is an island, such as `::Image{src="…" caption="…"}` on its own line or `:Perk{id="juggernog"}` in a sentence. `src/guides/vocabulary.ts` lists them all.
- The build stops at an unknown island, attribute or item. `vp test` checks every image, link and heading a guide points to.

## Guide Dates

- Do not edit `src/data/last-modified.json` by hand; `update-last-modified.yml` regenerates it from git history.
- When editing guides without changing what they say (formatting, component renames), put `[skip dates]` in **both** every commit subject and the PR title (squash merges keep only the PR title).
- Keep edits that change guide content in a separate PR without `[skip dates]`.

## UI Changes

- For any change that alters how the UI looks, capture before/after screenshots with `.agents/skills/ui-screenshots/SKILL.md` before filing or updating the PR, covering desktop + mobile widths and affected themes/states.
- For shared changes, capture a representative sample and list omitted pages.
- Include the screenshots in your reply and PR description (or list their file paths if upload is unavailable).
