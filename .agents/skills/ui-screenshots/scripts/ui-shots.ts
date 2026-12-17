#!/usr/bin/env bun
/**
 * Capture before/after screenshots of a UI change and pair the ones that differ.
 *
 *   .agents/skills/ui-screenshots/scripts/ui-shots --base origin/master \
 *     --page /bestiary/warden --page "/main-quests/black-ops-7/kowakujo@article table"
 *
 * "Before" is the base ref, built in a temporary git worktree with its own install.
 * "After" is this checkout as it is on disk, uncommitted edits included.
 * Each side runs through its own copy of verify-cod-zombies, so the two dev
 * servers never share a checkout or a Vite cache.
 */
import { execFileSync } from "node:child_process"
import { existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from "node:fs"
import { dirname, join, resolve } from "node:path"
import { fileURLToPath } from "node:url"
import { chromium, type Page } from "@playwright/test"
import sharp from "sharp"

const scriptDir = dirname(fileURLToPath(import.meta.url))
const repoRoot = resolve(scriptDir, "../../../..")
const verifyScript = ".agents/skills/verify-cod-zombies/scripts/codz-verify"

const VIEWPORTS = {
	desktop: { width: 1440, height: 900 },
	mobile: { width: 390, height: 844 },
} as const
const THEMES = ["light", "dark"] as const

type Side = "before" | "after" | "current"

interface Shot {
	name: string
	path: string
	selector: string | null
}

interface Options {
	base: string | null
	current: boolean
	shots: Shot[]
	full: boolean
	pad: number
	themes: readonly (typeof THEMES)[number][]
	viewports: (keyof typeof VIEWPORTS)[]
	out: string
}

function fail(message: string): never {
	console.error(`error=${message}`)
	process.exit(1)
}

function git(args: string[], cwd = repoRoot) {
	return execFileSync("git", args, { cwd, encoding: "utf8" }).trim()
}

function slug(path: string, selector: string | null) {
	const base = path.replace(/^\/+|\/+$/g, "").replace(/[^a-z0-9]+/gi, "-") || "home"
	return selector ? `${base}--${selector.replace(/[^a-z0-9]+/gi, "-")}` : base
}

function parseShot(value: string): Shot {
	const at = value.indexOf("@")
	const path = at === -1 ? value : value.slice(0, at)
	const selector = at === -1 ? null : value.slice(at + 1).trim() || null
	if (!path.startsWith("/")) fail(`--page must start with "/": ${value}`)
	return { name: slug(path, selector), path, selector }
}

function printHelp(): never {
	console.log(
		[
			"Usage: ui-shots [options] --page <path[@selector]>...",
			"",
			"Options:",
			"  --base <ref>                Base git ref for 'before' (default: merge-base with origin/master)",
			"  --current                   Capture only this checkout (skip base worktree, install, and diff)",
			'  --page <path[@selector]>    Route to capture, optionally scoped to first CSS match (repeatable)',
			"  --pad <px>                  Extra padding around @selector captures, in CSS pixels (default: 0)",
			"  --full                      Capture full page height instead of first viewport",
			"  --theme <light|dark>        Limit to one theme (default: both)",
			"  --viewport <desktop|mobile> Limit to one viewport (default: desktop 1440x900 + mobile 390x844)",
			"  --out <dir>                 Output directory (default: /tmp/codz-shots/<timestamp>)",
			"  -h, --help                  Show this help message",
		].join("\n"),
	)
	process.exit(0)
}

function parseArgs(argv: string[]): Options {
	const shots: Shot[] = []
	let base: string | null = null
	let current = false
	let full = false
	let pad = 0
	let themes: Options["themes"] = THEMES
	let viewports: Options["viewports"] = ["desktop", "mobile"]
	let out: string | null = null
	for (let i = 0; i < argv.length; i++) {
		const flag = argv[i]
		if (flag === "-h" || flag === "--help") printHelp()
		const value = argv[i + 1]
		switch (flag) {
			case "--base":
				base = value ?? fail("--base needs a ref")
				i++
				break
			case "--current":
				current = true
				break
			case "--page":
				shots.push(parseShot(value ?? fail("--page needs a path")))
				i++
				break
			case "--pad": {
				const raw = value ?? fail("--pad needs a pixel count")
				if (!/^\d+$/.test(raw)) fail("--pad must be a non-negative integer")
				pad = Number.parseInt(raw, 10)
				i++
				break
			}
			case "--full":
				full = true
				break
			case "--theme":
				if (value !== "light" && value !== "dark") fail("--theme is light or dark")
				themes = [value]
				i++
				break
			case "--viewport":
				if (value !== "desktop" && value !== "mobile") fail("--viewport is desktop or mobile")
				viewports = [value]
				i++
				break
			case "--out":
				out = resolve(value ?? fail("--out needs a directory"))
				i++
				break
			default:
				fail(`Unknown argument ${flag}. See .agents/skills/ui-screenshots/SKILL.md`)
		}
	}
	if (shots.length === 0) fail("Pass at least one --page")
	if (current && base !== null) fail("--current cannot be combined with --base")
	const ref = current ? null : (base ?? git(["merge-base", "HEAD", "origin/master"]))
	return {
		base: ref,
		current,
		shots,
		full,
		pad,
		themes,
		viewports,
		out: out ?? `/tmp/codz-shots/${Date.now()}`,
	}
}

/** Starts a dev server for one checkout with that checkout's own verify harness. */
function launch(checkout: string, runId: string) {
	if (!existsSync(join(checkout, verifyScript))) {
		fail(`${checkout} has no ${verifyScript}. Pick a base after the verify harness landed.`)
	}
	const output = execFileSync(join(checkout, verifyScript), ["launch"], {
		cwd: checkout,
		encoding: "utf8",
		env: { ...process.env, VERIFY_RUN_ID: runId },
		stdio: ["ignore", "pipe", "inherit"],
	})
	const baseUrl = /^baseUrl=(.+)$/m.exec(output)?.[1]
	if (!baseUrl) fail(`Launch in ${checkout} printed no baseUrl:\n${output}`)
	return baseUrl
}

function stop(checkout: string, runId: string) {
	try {
		execFileSync(join(checkout, verifyScript), ["cleanup"], {
			cwd: checkout,
			env: { ...process.env, VERIFY_RUN_ID: runId },
			stdio: "inherit",
		})
	} catch {
		console.error(`warning=cleanup failed for ${runId}; run codz-verify cleanup in ${checkout}`)
	}
}

/**
 * Brings every time-based animation and transition to rest: finite ones jump to their end and
 * endless ones hold their first frame. Playwright's `animations: "disabled"` would also jump
 * scroll-driven ones, such as `scroll-fade-x`, to their end and hide the fade they draw.
 * Settling can start new motion, such as an image fading in once it loads, so it repeats
 * until a pass finds nothing left to settle.
 */
async function settleAnimations(page: Page) {
	for (let pass = 0; pass < 5; pass++) {
		const settled = await page.evaluate(async () => {
			let count = 0
			for (const animation of document.getAnimations()) {
				const { playState, playbackRate, timeline, effect } = animation
				if (!(timeline instanceof DocumentTimeline) || playbackRate === 0) continue
				if (playState !== "running") continue
				if (effect?.getComputedTiming().endTime === Infinity) {
					animation.pause()
					animation.currentTime = 0
				} else {
					animation.finish()
				}
				count++
			}
			await new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)))
			return count
		})
		if (settled === 0) return
	}
}

async function capture(baseUrl: string, side: Side, options: Options) {
	const dir = join(options.out, "raw")
	mkdirSync(dir, { recursive: true })
	const browser = await chromium.launch({
		channel: "chromium",
		chromiumSandbox: false,
		args: ["--disable-dev-shm-usage"],
	})
	try {
		for (const theme of options.themes) {
			for (const viewportName of options.viewports) {
				const context = await browser.newContext({
					viewport: VIEWPORTS[viewportName],
					colorScheme: theme,
				})
				await context.addInitScript(t => localStorage.setItem("theme", t), theme)
				const page = await context.newPage()
				page.setDefaultTimeout(20_000)
				for (const shot of options.shots) {
					const suffix = side === "current" ? "" : `-${side}`
					const file = join(dir, `${shot.name}-${viewportName}-${theme}${suffix}.png`)
					await page.goto(baseUrl + shot.path, { waitUntil: "load", timeout: 120_000 })
					await page.waitForLoadState("networkidle", { timeout: 15_000 }).catch(() => undefined)
					if (shot.selector) {
						const element = page.locator(shot.selector).first()
						if ((await element.count()) === 0) {
							console.log(`missing=${side} ${shot.path} ${shot.selector}`)
							continue
						}
						if (options.pad > 0) {
							await element.evaluate(node =>
								node.scrollIntoView({ block: "center", inline: "nearest" }),
							)
							await settleAnimations(page)
							const box = await element.boundingBox()
							if (box === null) {
								console.log(`missing=${side} ${shot.path} ${shot.selector}`)
								continue
							}
							const viewport = VIEWPORTS[viewportName]
							const x = Math.max(0, Math.floor(box.x - options.pad))
							const y = Math.max(0, Math.floor(box.y - options.pad))
							const right = Math.min(viewport.width, Math.ceil(box.x + box.width + options.pad))
							const bottom = Math.min(viewport.height, Math.ceil(box.y + box.height + options.pad))
							await page.screenshot({
								path: file,
								clip: { x, y, width: Math.max(1, right - x), height: Math.max(1, bottom - y) },
							})
						} else {
							await element.scrollIntoViewIfNeeded()
							await settleAnimations(page)
							await element.screenshot({ path: file })
						}
					} else {
						await settleAnimations(page)
						await page.screenshot({ path: file, fullPage: options.full })
					}
				}
				await context.close()
			}
		}
	} finally {
		await browser.close()
	}
}

async function sameImage(a: string, b: string) {
	const [left, right] = await Promise.all([
		sharp(a).raw().toBuffer({ resolveWithObject: true }),
		sharp(b).raw().toBuffer({ resolveWithObject: true }),
	])
	return (
		left.info.width === right.info.width &&
		left.info.height === right.info.height &&
		left.data.equals(right.data)
	)
}

async function sideBySide(before: string, after: string, file: string, dark: boolean) {
	const [a, b] = await Promise.all([sharp(before).metadata(), sharp(after).metadata()])
	const gap = 24
	const head = 40
	const width = (a.width ?? 0) + (b.width ?? 0) + gap
	const height = Math.max(a.height ?? 0, b.height ?? 0) + head
	const fill = dark ? "#e5e5e5" : "#171717"
	const label = (text: string, left: number) => ({
		input: Buffer.from(
			`<svg width="200" height="${head}"><text x="8" y="26" font-family="sans-serif" font-size="20" font-weight="700" fill="${fill}">${text}</text></svg>`,
		),
		left,
		top: 0,
	})
	await sharp({
		create: { width, height, channels: 3, background: dark ? "#141414" : "#f5f5f5" },
	})
		.composite([
			label("Before", 0),
			label("After", (a.width ?? 0) + gap),
			{ input: before, left: 0, top: head },
			{ input: after, left: (a.width ?? 0) + gap, top: head },
		])
		.png()
		.toFile(file)
}

async function compare(options: Options) {
	const raw = join(options.out, "raw")
	const pairs = join(options.out, "compare")
	mkdirSync(pairs, { recursive: true })
	const names = [
		...new Set(readdirSync(raw).map(file => file.replace(/-(before|after)\.png$/, ""))),
	].sort()
	const changed: string[] = []
	const identical: string[] = []
	const unpaired: string[] = []
	for (const name of names) {
		const before = join(raw, `${name}-before.png`)
		const after = join(raw, `${name}-after.png`)
		if (!existsSync(before) || !existsSync(after)) {
			unpaired.push(name)
			continue
		}
		if (await sameImage(before, after)) {
			identical.push(name)
			continue
		}
		const file = join(pairs, `${name}.png`)
		await sideBySide(before, after, file, name.includes("-dark"))
		changed.push(file)
	}
	const index = [
		`# Screenshots`,
		``,
		`Before: \`${options.base}\`. After: this checkout.`,
		``,
		`## Changed (${changed.length})`,
		...changed.map(file => `- ${file}`),
		``,
		`## Identical (${identical.length})`,
		...identical.map(name => `- ${name}`),
		``,
		`## Only on one side (${unpaired.length})`,
		...unpaired.map(name => `- ${name}`),
		``,
	].join("\n")
	writeFileSync(join(options.out, "index.md"), index)
	for (const file of changed) console.log(`changed=${file}`)
	console.log(`identical=${identical.length}`)
	if (unpaired.length > 0) console.log(`unpaired=${unpaired.join(",")}`)
	console.log(`index=${join(options.out, "index.md")}`)
}

function writeCurrentIndex(options: Options) {
	const raw = join(options.out, "raw")
	const files = existsSync(raw)
		? readdirSync(raw)
				.filter(file => file.endsWith(".png"))
				.sort()
				.map(file => join(raw, file))
		: []
	const index = [
		"# Screenshots",
		"",
		"Captured from this checkout (`--current`).",
		"",
		`## Shots (${files.length})`,
		...files.map(file => `- ${file}`),
		"",
	].join("\n")
	writeFileSync(join(options.out, "index.md"), index)
	for (const file of files) console.log(`shot=${file}`)
	console.log(`index=${join(options.out, "index.md")}`)
}

const options = parseArgs(process.argv.slice(2))
const stamp = `${Date.now()}`
mkdirSync(options.out, { recursive: true })
console.log(`out=${options.out}`)

if (options.current) {
	let headRun: string | null = null
	try {
		headRun = `shots-current-${stamp}`
		console.log("step=capturing current")
		await capture(launch(repoRoot, headRun), "current", options)
		stop(repoRoot, headRun)
		headRun = null
		writeCurrentIndex(options)
	} finally {
		if (headRun) stop(repoRoot, headRun)
	}
} else {
	const baseSha = git(["rev-parse", "--verify", `${options.base}^{commit}`])
	const baseCheckout = join("/tmp/codz-shots-worktrees", stamp)
	console.log(`base=${options.base} (${baseSha.slice(0, 8)})`)

	let baseRun: string | null = null
	let headRun: string | null = null
	try {
		git(["worktree", "add", "--detach", baseCheckout, baseSha])
		console.log("step=installing base dependencies")
		execFileSync("bun", ["install", "--frozen-lockfile"], { cwd: baseCheckout, stdio: "ignore" })

		baseRun = `shots-before-${stamp}`
		console.log("step=capturing before")
		await capture(launch(baseCheckout, baseRun), "before", options)
		stop(baseCheckout, baseRun)
		baseRun = null

		headRun = `shots-after-${stamp}`
		console.log("step=capturing after")
		await capture(launch(repoRoot, headRun), "after", options)
		stop(repoRoot, headRun)
		headRun = null

		await compare(options)
	} finally {
		if (baseRun) stop(baseCheckout, baseRun)
		if (headRun) stop(repoRoot, headRun)
		if (existsSync(baseCheckout)) {
			git(["worktree", "remove", "--force", baseCheckout])
			rmSync(baseCheckout, { recursive: true, force: true })
		}
	}
}
