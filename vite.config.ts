import { cloudflare } from "@cloudflare/vite-plugin"
import { effectNative, recommended, style } from "@effect/tsgo/oxlint-presets"
import { DevToolsVite } from "@effect/ui-devtools/node"
import tailwindcss from "@tailwindcss/vite"
import { plugin as htmlServer } from "effect/ui/html/HtmlServerVite"
import { defineConfig, lazyPlugins, type Plugin } from "vite-plus"
import { playwright } from "vite-plus/test/browser-playwright"
import { SITE_ORIGIN } from "./src/utils/constants"
import { buildTimeData } from "./tools/vite/build-time-data"
import { codeFiles } from "./tools/vite/code-files"
import { guides } from "./tools/vite/guides"
import { htmlMeta } from "./tools/vite/html-meta"

const BROWSER_TESTS = "tests/**/*.browser.test.ts"

/** The packages the Worker uses. Found one by one, they reload it mid-startup in dev. */
const workerPackages = [
	"effect",
	"effect/Context",
	"effect/Effect",
	"effect/crypto",
	"effect/encoding",
	"effect/graphql",
	"effect/http",
	"effect/http-api",
	"effect/http/HttpMiddleware",
	"effect/http/HttpRouter",
	"effect/persistence",
	"effect/reactivity",
	"effect/ui",
	"effect/ui/html",
	"effect/ui/html/HtmlServer",
	"effect/ui/kit",
	"resend",
]

/**
 * Pages render in workerd through the Cloudflare plugin, in dev as in production.
 * HtmlServerVite's `configureServer` records the page template, then returns a hook that adds a
 * Node render middleware, which would answer before the Worker. This keeps only the first part.
 * Effect 4.3 makes this unnecessary, so remove it with that upgrade (Effect-TS/effect#11679).
 */
const renderInWorkerd = (plugin: ReturnType<typeof htmlServer>): Plugin => ({
	...plugin,
	configureServer(server) {
		plugin.configureServer(server)
	},
})

/**
 * Playwright sets this, so the Worker answers forms without sending email. `vp preview` gives the
 * Worker only the bindings of the build, so the E2E build carries it. A deploy builds without it.
 */
// oxlint-disable-next-line effecttsgo/process-env -- Vite reads the Playwright flag before the Effect runtime starts.
const mocksEmail = process.env.E2E_MOCK_EMAIL === "success"

const skipHtmlModulePreloads = (
	_filename: string,
	dependencies: Array<string>,
	{ hostType }: { readonly hostType: "html" | "js" },
) => (hostType === "html" ? [] : dependencies)

export default defineConfig(({ command }) => ({
	fmt: {
		useTabs: true,
		tabWidth: 2,
		printWidth: 100,
		singleQuote: false,
		jsxSingleQuote: false,
		quoteProps: "as-needed",
		trailingComma: "all",
		semi: false,
		arrowParens: "avoid",
		bracketSameLine: false,
		bracketSpacing: true,
		endOfLine: "lf",
		ignorePatterns: [
			".zed",
			".repos",
			"**/opengraph-manifest.json",
			"**/last-modified.json",
			"node_modules",
			".agent/**",
			".agents/**",
			".claude/**",
			".codex/**",
			".continue/**",
			".cursor/**",
			".gemini/**",
			".opencode/**",
			".pi/**",
			".roo/**",
			".windsurf/**",
			"tools/oxlint/anti-slop/**",
		],
		sortImports: {
			groups: [
				"type",
				"builtin",
				"external",
				["internal", "subpath"],
				["parent", "sibling", "index"],
				"style",
				"unknown",
			],
			newlinesBetween: false,
		},
		sortTailwindcss: {
			stylesheet: "./src/styles/globals.css",
			functions: ["cn", "clsx", "twMerge", "classTable"],
		},
	},
	lint: {
		plugins: ["typescript", "unicorn", "oxc", "vitest"],
		extends: [recommended, effectNative, style],
		jsPlugins: [
			{ name: "anti-slop", specifier: "./tools/oxlint/anti-slop/index.ts" },
			{
				name: "anti-slop-effect",
				specifier: "./tools/oxlint/anti-slop/effect/index.ts",
			},
			{ name: "vite-plus", specifier: "vite-plus/oxlint-plugin" },
			{ name: "shadcn", specifier: "@shadcn/lint" },
			{ name: "project", specifier: "./tools/oxlint/project/index.ts" },
		],
		rules: {
			"vitest/no-standalone-expect": [
				"warn",
				{ additionalTestBlockFunctions: ["it.effect", "it.prop", "it.effect.prop"] },
			],
			"vitest/expect-expect": ["warn", { assertFunctionNames: ["expect", "expect*", "assert*"] }],
			"no-unused-vars": [
				"warn",
				{
					argsIgnorePattern: "^_",
					varsIgnorePattern: "^_",
					ignoreRestSiblings: true,
				},
			],
			"oxc/no-accumulating-spread": "error",
			"anti-slop/no-array-filter-map": "error",
			"anti-slop/no-reduce-accumulator-copy": "error",
			"anti-slop/no-chained-type-assertions": "error",
			"anti-slop/no-conditional-empty-object-spread": "error",
			"anti-slop/no-known-value-widening": "error",
			"anti-slop/no-module-mocking": "error",
			"anti-slop/no-object-parameters": "error",
			"anti-slop/no-reflect-apply": "error",
			"anti-slop/no-reflect-get": "error",
			"anti-slop/no-runtime-typeof": "error",
			"anti-slop/no-shape-in-symbol-names": "error",
			"anti-slop/no-unknown-parameters": "error",
			"anti-slop/no-unknown-returns": "error",
			"anti-slop/no-unknown-type-aliases": "error",
			"anti-slop/no-unsafe-dictionary-type": "error",
			"anti-slop/no-widen-then-assert": "error",
			"anti-slop/require-readable-spacing": "error",
			"anti-slop/require-safety-comment-for-type-assertion": "error",
			"anti-slop-effect/no-manual-effect-error-tag": "error",
			"anti-slop-effect/no-manual-tag-comparison": "error",
			"anti-slop-effect/no-manual-tagged-construction": "error",
			"anti-slop-effect/no-service-constructor-imports": "error",
			"anti-slop-effect/prefer-effect-match": "error",
			"vite-plus/prefer-vite-plus-imports": "error",
			"shadcn/no-unknown-classes": "error",
			"shadcn/require-static-classes": "warn",
			// Every color comes from a token in src/styles/globals.css, so a new title palette is one edit.
			"shadcn/no-raw-colors": "error",
			"project/prefer-at-alias": "error",
			"project/no-alias-in-vite-dynamic-import": "error",
			"project/use-cn-package": "error",
			"project/require-cn-classes": "error",
			"effecttsgo/unstable-api-usage": "off",
			"effecttsgo/experimental-api-usage": "off",
			// Lazy page loaders, Vite hooks and Vitest/Playwright must return Promises.
			"effecttsgo/async-function": "off",
			// These helpers are called directly. Function.dual changes one-argument calls when a later parameter is optional.
			"effecttsgo/missing-pipeable-signature": "off",
		},
		overrides: [
			{
				files: ["src/emails/**/*.ts"],
				rules: {
					// Email clients cannot read CSS variables, so emails use the hex palette in email-theme.ts.
					"shadcn/no-raw-colors": "off",
				},
			},
			{
				files: ["tests/**/*.{ts,tsx}", "scripts/**/*.{ts,tsx}"],
				rules: {
					// Node test and script I/O stays on node:fs, node:path, and node:child_process.
					"effecttsgo/node-builtin-import": "off",
				},
			},
			{
				files: ["tests/e2e/**/*.spec.ts"],
				rules: {
					"no-restricted-imports": [
						"error",
						{
							paths: [
								{
									name: "@playwright/test",
									importNames: ["test"],
									message: "Import `test` from ./test, which keeps AdSense and other sites out.",
								},
							],
						},
					],
				},
			},
			{
				files: ["tools/vite/**/*.ts", "tests/guides/**/*.ts"],
				rules: {
					// Guides become JSON outside an Effect runtime, from values the build made itself.
					"effecttsgo/global-json": "off",
				},
			},
			{
				files: [
					"playwright.config.ts",
					"vitest.setup.ts",
					"tests/**/*.{ts,tsx}",
					"scripts/generate-og-images.tsx",
					"scripts/og/**/*.{ts,tsx}",
					"src/data/**/*.ts",
					"src/emails/**/*.ts",
					"src/utils/**/*.ts",
				],
				rules: {
					// Frontend, Playwright, and tests read process.env directly. Effect services keep Config.
					"effecttsgo/process-env": "off",
				},
			},
		],
		settings: {
			// Lets shadcn lint read the classes inside src/utils/class-table.ts tables.
			shadcn: { variantFunctions: ["classTable"] },
		},
		options: {
			typeAware: true,
			typeCheck: true,
		},
		env: {
			builtin: true,
		},
		ignorePatterns: [
			".repos",
			"**/last-modified.json",
			"node_modules",
			"dist",
			"out",
			"coverage",
			".agent/**",
			".agents/**",
			".claude/**",
			".codex/**",
			".continue/**",
			".cursor/**",
			".gemini/**",
			".opencode/**",
			".pi/**",
			".roo/**",
			".windsurf/**",
			"tools/oxlint/anti-slop/**",
		],
	},
	test: {
		globals: true,
		isolate: false,
		projects: [
			{
				extends: true,
				test: {
					name: "node",
					include: ["tests/**/*.test.{ts,tsx}"],
					exclude: [BROWSER_TESTS],
					setupFiles: ["./vitest.setup.ts"],
				},
			},
			{
				// Tests that need a real DOM. The rest drive components in memory, which is faster.
				extends: true,
				// Bundled up front from a scan of the tests. One by one, Effect's files take four times as long.
				optimizeDeps: { noDiscovery: false },
				test: {
					name: "browser",
					include: [BROWSER_TESTS],
					setupFiles: ["./vitest.browser.setup.ts"],
					browser: {
						enabled: true,
						headless: true,
						screenshotFailures: false,
						provider: playwright(),
						instances: [{ browser: "chromium" }],
					},
				},
			},
		],
	},
	server: {
		port: 3000,
	},
	preview: {
		port: 3000,
		host: "127.0.0.1",
	},
	resolve: {
		tsconfigPaths: true,
	},
	build: {
		// Split, a guide's styles would arrive with its lazy code, after the guide is drawn, and move it.
		cssCodeSplit: false,
		// Effect shares the entry chunk, about 650 kB. `check:bundle` holds the real budget, in gzip.
		chunkSizeWarningLimit: 700,
		// A warning such as INEFFECTIVE_DYNAMIC_IMPORT means a lazy split broke, so the build stops.
		// Plugin timings vary from run to run and say nothing about the output.
		rolldownOptions: {
			onLog(level, log, handler) {
				if (level === "warn" && log.code !== "PLUGIN_TIMINGS") throw new Error(log.message)
				handler(level, log)
			},
		},
		modulePreload: { resolveDependencies: skipHtmlModulePreloads },
	},
	// HtmlServerVite's `buildApp` builds the client, then the Worker, then prerenders into the
	// client output. The Cloudflare plugin's post hook skips what is already built.
	builder: { buildApp: async () => {} },
	environments: { ssr: { optimizeDeps: { include: workerPackages } } },
	// The browser loads Effect's ESM as it is. Pre-bundled, its import URLs go stale on restart.
	optimizeDeps: { noDiscovery: true, include: [] },
	// `lazyPlugins` returns `undefined` while Vite+ reads config metadata, where no plugins run.
	plugins:
		lazyPlugins(() =>
			// oxlint-disable-next-line effecttsgo/process-env -- Vite checks Vitest's env flag before the Effect runtime starts.
			process.env.VITEST === "true"
				? // Tests open guides too, as JSON like the site does.
					[guides()]
				: [
						// Swaps an edited component in place and keeps the page's state, in dev only.
						DevToolsVite.plugin(),
						tailwindcss(),
						buildTimeData(),
						guides(),
						htmlMeta(),
						codeFiles(),
						// Before `cloudflare`, so the template is recorded before it imports the Worker entry.
						renderInWorkerd(
							htmlServer({
								entry: "/src/entry.server.ts",
								origin: SITE_ORIGIN,
								serverOutDir: ".cloudflare/output/v1/workers/default/bundle",
							}),
						),
						cloudflare({
							viteEnvironment: { name: "ssr" },
							config: loaded => ({
								...loaded,
								worker: {
									...loaded.worker,
									// Dev would answer `/` with the bare template, as it has no prerendered pages.
									...(command === "serve" && {
										assets: { ...loaded.worker.assets, runWorkerFirst: ["/"] },
									}),
									env: {
										...loaded.worker.env,
										...(mocksEmail && { E2E_MOCK_EMAIL: { type: "text", value: "success" } }),
									},
								},
							}),
						}),
					],
		) ?? [],
}))
