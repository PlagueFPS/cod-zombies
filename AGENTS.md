<!--VITE PLUS START-->

# Using Vite+, the Unified Toolchain for the Web

This project is using Vite+, a unified toolchain built on top of Vite, Rolldown, Vitest, tsdown, Oxlint, Oxfmt, and Vite Task. Vite+ wraps runtime management, package management, and frontend tooling in a single global CLI called `vp`. Vite+ is distinct from Vite, and it invokes Vite through `vp dev` and `vp build`. Run `vp help` to print a list of commands and `vp <command> --help` for information about a specific command.

Docs are local at `node_modules/vite-plus/docs` or online at https://viteplus.dev/guide/.

## Built-in Commands vs Scripts

`vp <name>` runs a built-in command. `vpr <name>` runs a `package.json` script or a `vite.config.ts` task. Scripts cannot overwrite built-ins, so `vp dev` and `vpr dev` may do different things. Check `package.json` and `vite.config.ts` first, and run `vpr <name>` when the project defines a script or task with that name.

## Running Scripts

Run TypeScript and JavaScript files with `vpx <file>`, for example `vpx ./scripts/seed.ts --dry-run`. It handles enums, decorators, JSX, and tsconfig `paths`, so do not add `tsx` or `ts-node` to run scripts. `vpx --watch <file>` reruns the file when a file it uses changes, in place of `tsx watch`. `vp node <file>` runs plain Node.js.

## Tool Versions

Run `vp toolchain` to show versions and relationships in the active Vite+
release. Add a tool name to select part of the graph. For example, run
`vp toolchain vite`. Use `--global` to ignore the local `vite-plus` package. Use
`vp why <package>` to show the package-manager dependency graph.

## Review Checklist

- [ ] Run `vp install` after pulling remote changes and before getting started.
- [ ] Run `vp check` and `vp test` to format, lint, type check and test changes.
- [ ] Check if there are `vite.config.ts` tasks or `package.json` scripts necessary for validation, run via `vpr <script>`.
- [ ] If setup, runtime, or package-manager behavior looks wrong, run `vp env doctor` and include its output when asking for help.

<!--VITE PLUS END-->

## Project Scripts & Effect Linting

`vite.config.ts` enables `effecttsgo/*` rules via `@effect/tsgo`. Always run linting and full checks through the package scripts (`vpr check`, `vpr lint`, `vpr lint:fix`) rather than bare `vp check` or `vp lint`, because bare `vp` runs stock Oxlint without the `effect-tsgo --tsrs-lint` wrapper and fails on the `effecttsgo` plugin.

| Command         | Purpose                                                              |
| --------------- | -------------------------------------------------------------------- |
| `vp install`    | Install dependencies and run `effect-tsgo patch --tsrs`.             |
| `vpr check`     | Format check, Oxlint (with Effect rules), and `tsrs` type checking.  |
| `vpr lint`      | Run Oxlint with `effect-tsgo --tsrs-lint`.                           |
| `vpr lint:fix`  | Run Oxlint with autofix via `effect-tsgo --tsrs-lint`.               |
| `vpr typecheck` | Run standalone `tsrs --noEmit`.                                      |
| `vpr typegen`   | Regenerate Cloudflare Wrangler worker types.                         |
| `vp test`       | Run Vitest unit/integration tests (`vpr test:watch` for watch mode). |
| `vpr test:e2e`  | Run Playwright E2E tests (`vpr test:all` for unit + E2E).            |
| `vp dev`        | Start the development server.                                        |
| `vp build`      | Build the application.                                               |
| `vpr email`     | Start the React Email preview server.                                |
| `vpr broadcast` | Preview or send newsletter broadcasts.                               |

## Imports

Use the `@/*` alias from `tsconfig.json` for imports inside the repo. The alias points at `./src/*`. Import `cn` from the `cn` package. In `import.meta.glob` and in dynamic `import()`, use `./` or `../`. Vite resolves those strings itself. An `@/` path in them breaks the build.

## Guide Dates

A guide's "last updated" date is the time of the newest commit that edited its `.mdx` file. `scripts/generate-last-modified.ts` writes these dates to `src/data/last-modified.json`. The `update-last-modified.yml` workflow runs it on PRs that touch guides. Do not edit the JSON by hand.

When a change edits guides without changing what they say, such as formatting or renaming a component, put `[skip dates]` in two places:

1. **The subject of each commit** that edits guides. The marker has no effect in the commit body.
2. **The PR title.** Squash merges keep only the title. Without the marker there, every edited guide gets a new date after the merge.

Leave the marker out when a PR changes what any guide says, because it applies to every edit in the commit. Put those changes in a separate PR. Added and renamed files always get the commit's date.

## UI Changes

For any change that alters how the UI looks, provide before and after screenshots. Show them in your reply, and add them to the PR description if you can upload images. If you cannot, list their file paths in your reply.

Take them with the `ui-screenshots` skill (`.agents/skills/ui-screenshots/SKILL.md`) before you file or update the PR. One command captures both sides, at both widths and in both themes.

- Capture "before" from the PR's base commit and "after" from your change. Use the same page, viewport, theme, and state for both.
- Include desktop and mobile widths, plus each theme or state the change affects.
- If one shared change affects many pages, capture a representative sample and say which pages you left out.
