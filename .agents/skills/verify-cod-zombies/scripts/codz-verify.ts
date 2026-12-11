#!/usr/bin/env bun
/**
 * Launch, check, drive, and stop a disposable Call of Duty: Zombies Guides dev server.
 *
 *   .agents/skills/verify-cod-zombies/scripts/codz-verify launch
 *   .agents/skills/verify-cod-zombies/scripts/codz-verify doctor
 *   .agents/skills/verify-cod-zombies/scripts/codz-verify drive main-quests
 *   .agents/skills/verify-cod-zombies/scripts/codz-verify cleanup
 */
import { execFileSync, spawn, type ChildProcess } from "node:child_process"
import { createServer } from "node:net"
import {
	closeSync,
	existsSync,
	mkdirSync,
	mkdtempSync,
	openSync,
	readFileSync,
	readdirSync,
	readlinkSync,
	realpathSync,
	rmSync,
	writeFileSync,
} from "node:fs"
import { dirname, join, resolve } from "node:path"
import { fileURLToPath } from "node:url"
import { chromium, expect, type Locator, type Page } from "@playwright/test"
import { Option } from "effect"
import { getMapsWithMainQuest } from "../../../../src/data/maps"
import { MAIN_QUEST_DIFFICULTIES } from "../../../../src/utils/constants"
import { isInternalHref, slugify } from "../../../../src/utils/shared-functions"
import {
	buildSiteRouteIndex,
	extractLinksFromMdx,
	findUnclosedMarkdownLinks,
	loadMdxCorpus,
	resolveFragment,
	resolveInternalPath,
	splitHref,
} from "../../../../tests/mdx/mdx-link-validation"

const SITE_TITLE = "Call of Duty: Zombies Guides"

const FEATURES = ["main-quests", "side-quests", "relics", "bestiary", "maps"] as const

type Feature = (typeof FEATURES)[number]

type CommandName = "launch" | "doctor" | "drive" | "cleanup"

interface RunMeta {
	runId: string
	pid: number
	port: number
	baseUrl: string
	logPath: string
	repoRoot: string
	gitRevision: string
	startedAt: string
}

const scriptDir = dirname(fileURLToPath(import.meta.url))
const repoRoot = resolve(scriptDir, "../../../..")
const stateRoot = "/tmp/codz-verify"

const serverEnv = {
	LINEAR_API_KEY: "playwright-linear-api-key",
	LINEAR_TEAM_ID: "playwright-linear-team-id",
	E2E_MOCK_EMAIL: "success",
	RESEND_API_KEY: "playwright-resend-api-key",
	RESEND_AUDIENCE_ID: "playwright-resend-audience-id",
}

function fail(message: string): never {
	console.error(message)
	process.exit(1)
}

function sleep(ms: number) {
	return new Promise(resolveSleep => {
		setTimeout(resolveSleep, ms)
	})
}

function readMetaFile(path: string): RunMeta | null {
	if (!existsSync(path)) return null
	const parsed: unknown = JSON.parse(readFileSync(path, "utf8"))
	if (!isRunMeta(parsed)) return null
	return parsed
}

function isRunMeta(value: unknown): value is RunMeta {
	if (typeof value !== "object" || value === null) return false
	if (!("runId" in value) || typeof value.runId !== "string") return false
	if (!("pid" in value) || typeof value.pid !== "number") return false
	if (!("port" in value) || typeof value.port !== "number") return false
	if (!("baseUrl" in value) || typeof value.baseUrl !== "string") return false
	if (!("logPath" in value) || typeof value.logPath !== "string") return false
	if (!("repoRoot" in value) || typeof value.repoRoot !== "string") return false
	if (!("gitRevision" in value) || typeof value.gitRevision !== "string") return false
	if (!("startedAt" in value) || typeof value.startedAt !== "string") return false
	return true
}

function isAlive(pid: number) {
	try {
		process.kill(pid, 0)
		return true
	} catch {
		return false
	}
}

function runDir(runId: string) {
	return join(stateRoot, runId)
}

function metaPath(runId: string) {
	return join(runDir(runId), "meta.json")
}

function evidenceDir(runId: string) {
	const override = process.env.VERIFY_EVIDENCE_DIR
	if (override) return join(override, runId)
	return join("/tmp/codz-verify-evidence", runId)
}

function gitRevision() {
	try {
		return execFileSync("git", ["rev-parse", "HEAD"], { cwd: repoRoot, encoding: "utf8" }).trim()
	} catch {
		return "unknown"
	}
}

/** Runs this checkout recorded, newest first. Other worktrees share `stateRoot`. */
function checkoutRuns(): RunMeta[] {
	if (!existsSync(stateRoot)) return []
	const found: RunMeta[] = []
	for (const entry of readdirSync(stateRoot, { withFileTypes: true })) {
		if (!entry.isDirectory()) continue
		const meta = readMetaFile(join(stateRoot, entry.name, "meta.json"))
		if (meta?.repoRoot === repoRoot) found.push(meta)
	}
	return found.sort((a, b) => b.startedAt.localeCompare(a.startedAt))
}

function refuseOtherCheckout(meta: RunMeta) {
	if (meta.repoRoot !== repoRoot) {
		fail(`Run ${meta.runId} belongs to ${meta.repoRoot}, not ${repoRoot}.`)
	}
}

function resolveRunId(): string {
	const fromEnv = process.env.VERIFY_RUN_ID
	if (fromEnv) return fromEnv
	const latest = checkoutRuns()[0]
	if (latest) return latest.runId
	fail("No verification run is recorded for this checkout. Launch one, or set VERIFY_RUN_ID.")
}

function loadMeta(): RunMeta {
	const runId = resolveRunId()
	const meta = readMetaFile(metaPath(runId))
	if (!meta) fail(`No meta for run ${runId} at ${metaPath(runId)}`)
	refuseOtherCheckout(meta)
	return meta
}

function cmdline(pid: number) {
	try {
		return readFileSync(`/proc/${pid}/cmdline`, "utf8").replaceAll("\0", " ").trim()
	} catch {
		return ""
	}
}

function processCwd(pid: number) {
	try {
		return realpathSync(`/proc/${pid}/cwd`)
	} catch {
		return ""
	}
}

function foreignDevServers(ourPid: number | null): number[] {
	const conflicts: number[] = []
	// The calling shell's command line can mention "vite" or "dev" without being a server.
	const callers = ancestors(process.pid)
	let entries: string[] = []
	try {
		entries = readdirSync("/proc")
	} catch {
		return conflicts
	}
	for (const entry of entries) {
		if (!/^\d+$/.test(entry)) continue
		const pid = Number(entry)
		if (callers.has(pid)) continue
		if (ourPid !== null && pid === ourPid) continue
		const command = cmdline(pid)
		if (!command.includes("vite") && !command.includes(" dev")) continue
		if (processCwd(pid) !== repoRoot) continue
		if (ourPid !== null && sameGroup(pid, ourPid)) continue
		conflicts.push(pid)
	}
	return conflicts
}

/** Fields of `/proc/<pid>/stat` after the command name: state, ppid, pgrp, … */
function procStat(pid: number): string[] {
	try {
		const stat = readFileSync(`/proc/${pid}/stat`, "utf8")
		return stat.slice(stat.lastIndexOf(")") + 2).split(" ")
	} catch {
		return []
	}
}

function sameGroup(pid: number, leader: number) {
	return procStat(pid)[2] === String(leader)
}

function ancestors(pid: number) {
	const seen = new Set<number>()
	let current = pid
	while (current > 1 && !seen.has(current)) {
		seen.add(current)
		current = Number(procStat(current)[1] ?? 0)
	}
	return seen
}

/** Live (not zombie) processes whose group leader is `leader`. */
function groupMembers(leader: number): number[] {
	return readdirSync("/proc")
		.filter(entry => /^\d+$/.test(entry))
		.map(Number)
		.filter(pid => sameGroup(pid, leader) && procStat(pid)[0] !== "Z")
}

async function reservePort() {
	for (let port = 4180; port < 4280; port += 1) {
		const free = await new Promise<boolean>(resolveFree => {
			const server = createServer()
			server.once("error", () => resolveFree(false))
			server.listen(port, "127.0.0.1", () => {
				server.close(() => resolveFree(true))
			})
		})
		if (free) return port
	}
	fail("No free verification port in 4180-4279.")
}

async function waitUntilReady(meta: RunMeta, child: ChildProcess) {
	const deadline = Date.now() + 120_000
	while (Date.now() < deadline) {
		if (child.exitCode !== null) {
			fail(`Dev server exited with code ${child.exitCode}. See ${meta.logPath}`)
		}
		try {
			const response = await fetch(meta.baseUrl, { redirect: "follow" })
			const html = await response.text()
			if (response.ok && html.includes(SITE_TITLE)) return
		} catch {
			// Server is still booting.
		}
		await sleep(500)
	}
	fail(`Dev server did not become ready within 120s. See ${meta.logPath}`)
}

async function launch() {
	const existing = checkoutRuns().filter(run => isAlive(run.pid))
	if (existing.length > 0) {
		const ids = existing.map(run => run.runId).join(", ")
		fail(
			`A verification server is already running for this checkout (${ids}). Clean it up before launching another.`,
		)
	}
	const outsiders = foreignDevServers(null)
	if (outsiders.length > 0) {
		fail(
			`Refusing to start a second Vite server in ${repoRoot}. Live dev pid(s): ${outsiders.join(", ")}.`,
		)
	}

	const runId = process.env.VERIFY_RUN_ID ?? `${Date.now()}`
	const recorded = readMetaFile(metaPath(runId))
	if (recorded) refuseOtherCheckout(recorded)
	const port = await reservePort()
	const dir = runDir(runId)
	mkdirSync(dir, { recursive: true })
	const logPath = join(dir, "server.log")
	const meta: RunMeta = {
		runId,
		pid: 0,
		port,
		baseUrl: `http://127.0.0.1:${port}`,
		logPath,
		repoRoot,
		gitRevision: gitRevision(),
		startedAt: new Date().toISOString(),
	}

	const logFd = openSync(logPath, "a")
	const child = spawn(
		process.execPath,
		["run", "dev", "--", "--host", "127.0.0.1", "--port", String(port)],
		{
			cwd: repoRoot,
			detached: true,
			env: { ...process.env, ...serverEnv },
			stdio: ["ignore", logFd, logFd],
		},
	)
	child.unref()
	closeSync(logFd)
	if (!child.pid) fail("Failed to spawn the dev server.")
	meta.pid = child.pid
	writeFileSync(metaPath(runId), JSON.stringify(meta, null, 2))
	await waitUntilReady(meta, child)
	console.log(`runId=${meta.runId}`)
	console.log(`baseUrl=${meta.baseUrl}`)
	console.log(`pid=${meta.pid}`)
	console.log(`log=${meta.logPath}`)
	console.log(`git=${meta.gitRevision}`)
	console.log("ready=yes")
}

function listeningInodes(port: number) {
	const hexPort = port.toString(16).toUpperCase().padStart(4, "0")
	const inodes: string[] = []
	for (const file of ["/proc/net/tcp", "/proc/net/tcp6"]) {
		if (!existsSync(file)) continue
		const lines = readFileSync(file, "utf8").split("\n").slice(1)
		for (const line of lines) {
			const parts = line.trim().split(/\s+/)
			const local = parts[1]
			const state = parts[3]
			const inode = parts[9]
			if (!local || state !== "0A" || !inode) continue
			if (local.toUpperCase().endsWith(`:${hexPort}`)) inodes.push(inode)
		}
	}
	return inodes
}

/**
 * Descendants of `pid`. A child is recorded on the thread that started it
 * (`vp` starts Vite from a worker), so every task's children file is read.
 */
function processTree(pid: number) {
	const seen = new Set<number>()
	const stack = [pid]
	while (stack.length > 0) {
		const current = stack.pop()
		if (current === undefined || seen.has(current)) continue
		seen.add(current)
		const taskDir = `/proc/${current}/task`
		let tids: string[] = []
		try {
			tids = readdirSync(taskDir)
		} catch {
			continue
		}
		for (const tid of tids) {
			try {
				const children = readFileSync(join(taskDir, tid, "children"), "utf8")
				for (const child of children.split(/\s+/).filter(Boolean)) stack.push(Number(child))
			} catch {
				// thread exited
			}
		}
	}
	return seen
}

function ownsListenPort(pid: number, port: number) {
	const inodes = new Set(listeningInodes(port))
	if (inodes.size === 0) return false
	for (const candidate of processTree(pid)) {
		const fdDir = `/proc/${candidate}/fd`
		if (!existsSync(fdDir)) continue
		let fds: string[] = []
		try {
			fds = readdirSync(fdDir)
		} catch {
			continue
		}
		for (const fd of fds) {
			try {
				const target = readlinkSync(join(fdDir, fd))
				const match = /^socket:\[(\d+)\]$/.exec(target)
				if (match?.[1] && inodes.has(match[1])) return true
			} catch {
				// fd disappeared
			}
		}
	}
	return false
}

function checkCatalogSchemaInvariants(): string[] {
	const problems: string[] = []
	const allowed = new Set<string>(MAIN_QUEST_DIFFICULTIES)

	for (const map of getMapsWithMainQuest()) {
		if (Option.isSome(map.difficulty)) {
			if (!allowed.has(map.difficulty.value)) {
				problems.push(`catalog: map ${map.id} has invalid difficulty ${map.difficulty.value}`)
			}
			const expectedSlug = map.difficulty.value.toLowerCase().replace(/\s+/g, "-")
			if (slugify(map.difficulty.value) !== expectedSlug) {
				problems.push(
					`catalog: map ${map.id} difficulty slug mismatch ${slugify(map.difficulty.value)} !== ${expectedSlug}`,
				)
			}
		}
		if (Option.isSome(map.estimatedTimeMins)) {
			const { min, max } = map.estimatedTimeMins.value
			if (min > max) {
				problems.push(`catalog: map ${map.id} estimatedTimeMins has min ${min} > max ${max}`)
			}
		}
	}

	return problems
}

async function checkMdxLinkIntegrity(): Promise<string[]> {
	const problems: string[] = []
	const corpus = loadMdxCorpus()
	const routeIndex = await buildSiteRouteIndex()

	for (const file of corpus) {
		for (const issue of findUnclosedMarkdownLinks(file.content)) {
			problems.push(`mdx-link: ${file.label}:${issue.line} unclosed link: ${issue.excerpt}`)
		}

		for (const link of extractLinksFromMdx(file.content)) {
			if (!isInternalHref(link.href)) continue

			const { pathname, hash } = splitHref(link.href)

			if (pathname && !resolveInternalPath(pathname, routeIndex)) {
				problems.push(`mdx-link: ${file.label}:${link.line} unknown internal path: ${pathname}`)
				continue
			}

			if (!resolveFragment(pathname, hash, routeIndex, file.contentPath)) {
				problems.push(`mdx-link: ${file.label}:${link.line} unknown heading anchor: #${hash}`)
			}
		}
	}

	return problems
}

async function doctor() {
	const meta = loadMeta()
	const problems: string[] = []
	if (!isAlive(meta.pid)) problems.push(`pid ${meta.pid} is not running`)
	if (gitRevision() !== meta.gitRevision) problems.push("git revision changed since launch")
	if (isAlive(meta.pid) && !ownsListenPort(meta.pid, meta.port)) {
		problems.push(`pid ${meta.pid} does not listen on ${meta.baseUrl}`)
	}
	let title = ""
	try {
		const response = await fetch(meta.baseUrl)
		const html = await response.text()
		const matched = /<title>([^<]*)<\/title>/.exec(html)
		title = matched?.[1] ?? ""
		if (!response.ok) problems.push(`GET / returned ${response.status}`)
		if (!title.includes(SITE_TITLE)) problems.push(`unexpected page title: ${title}`)
		if (!html.includes(SITE_TITLE)) problems.push(`response body is missing ${SITE_TITLE}`)
	} catch (error) {
		const message = error instanceof Error ? error.message : "fetch failed"
		problems.push(message)
	}
	console.log(`runId=${meta.runId}`)
	console.log(`baseUrl=${meta.baseUrl}`)
	console.log(`pid=${meta.pid}`)
	console.log(`portOwned=${ownsListenPort(meta.pid, meta.port)}`)
	console.log(`title=${title}`)
	console.log(`git=${meta.gitRevision}`)
	console.log(`log=${meta.logPath}`)
	console.log(`emailMock=${serverEnv.E2E_MOCK_EMAIL}`)
	const catalogProblems = checkCatalogSchemaInvariants()
	const linkProblems = await checkMdxLinkIntegrity()
	problems.push(...catalogProblems, ...linkProblems)
	console.log(`catalogInvariants=${catalogProblems.length === 0 ? "valid" : "invalid"}`)
	console.log(`mdxLinks=${linkProblems.length === 0 ? "valid" : "invalid"}`)

	if (problems.length > 0) {
		for (const problem of problems) console.log(`problem=${problem}`)
		process.exit(1)
	}
	console.log("healthy=yes")
}

async function killRun(meta: RunMeta) {
	try {
		process.kill(-meta.pid, "SIGTERM")
	} catch {
		// already gone
	}
	const deadline = Date.now() + 15_000
	while (groupMembers(meta.pid).length > 0) {
		if (Date.now() > deadline) {
			fail(`Run ${meta.runId} is still stopping: pid(s) ${groupMembers(meta.pid).join(", ")}.`)
		}
		await sleep(100)
	}
}

async function cleanup() {
	const runId = process.env.VERIFY_RUN_ID
	const targets = runId ? [runId] : checkoutRuns().map(run => run.runId)
	if (targets.length === 0) {
		console.log("cleanup=nothing-to-stop")
		return
	}
	for (const id of targets) {
		const meta = readMetaFile(metaPath(id))
		if (meta) {
			refuseOtherCheckout(meta)
			await killRun(meta)
		}
		rmSync(runDir(id), { recursive: true, force: true })
		console.log(`stopped=${id}`)
		console.log(`evidenceKept=${evidenceDir(id)}`)
	}
}

function parseFeature(value: string | undefined): Feature {
	switch (value) {
		case "main-quests":
		case "side-quests":
		case "relics":
		case "bestiary":
		case "maps":
			return value
		default:
			fail(`drive requires one of: ${FEATURES.join(", ")}`)
	}
}

async function openPage(baseUrl: string) {
	const browser = await chromium.launch({
		channel: "chromium",
		chromiumSandbox: false,
		args: ["--disable-dev-shm-usage"],
	})
	try {
		const context = await browser.newContext({ viewport: { width: 1280, height: 900 } })
		await context.addInitScript(() => {
			localStorage.setItem(
				"react-scan-options",
				JSON.stringify({ enabled: false, showToolbar: false, showFPS: false }),
			)
		})
		const page = await context.newPage()
		page.setDefaultTimeout(20_000)
		page.setDefaultNavigationTimeout(45_000)
		await page.goto(baseUrl, { waitUntil: "domcontentloaded" })
		await page.getByRole("heading", { name: /Unlock the Secrets of/ }).waitFor()
		await page.waitForFunction(() => {
			const trigger = document.querySelector('header [data-slot="drawer-trigger"]')
			return trigger && Object.keys(trigger).some(key => key.startsWith("__react"))
		})
		return { browser, page }
	} catch (error) {
		await browser.close()
		throw error
	}
}

function featureDir(root: string, feature: Feature) {
	const dir = join(root, feature)
	if (existsSync(dir)) return mkdtempSync(join(dir, "attempt-"))
	mkdirSync(dir, { recursive: true })
	return dir
}

function logStep(dir: string, line: string) {
	console.log(line)
	writeFileSync(join(dir, "steps.log"), `${line}\n`, { flag: "a" })
}

async function hideDevOverlays(page: Page) {
	await page.evaluate(() => {
		const overlays = document.querySelectorAll(
			"[data-react-scan], #react-scan-toolbar-root, #react-scan-root",
		)
		overlays.forEach(node => {
			node.remove()
		})
		document.querySelectorAll("canvas").forEach(canvas => {
			if (canvas.style.position === "fixed") canvas.remove()
		})
		document.querySelectorAll('button[aria-label="Open TanStack Devtools"]').forEach(node => {
			if (node instanceof HTMLElement) node.style.display = "none"
		})
	})
}

async function shot(page: Page, dir: string, name: string) {
	await hideDevOverlays(page)
	const path = join(dir, name)
	await page.screenshot({ path, fullPage: false, animations: "disabled" })
	logStep(dir, `screenshot=${path}`)
	return path
}

async function snapshot(page: Page, dir: string, name: string) {
	await hideDevOverlays(page)
	const path = join(dir, name)
	const body = await page.locator("body").ariaSnapshot()
	writeFileSync(path, body)
	logStep(dir, `aria=${path}`)
	return path
}

async function clickLink(page: Page, name: string | RegExp) {
	await page.getByRole("link", { name }).click()
}

async function goHome(page: Page) {
	await page.getByRole("link", { name: "Go to Home Page" }).first().click()
	await page.getByRole("heading", { name: /Unlock the Secrets of/ }).waitFor()
}

async function searchAndOpen(page: Page, name: string) {
	const input = page.getByPlaceholder("Search quests, relics, zombies, maps")
	await page.getByRole("button", { name: /^Search/ }).click()
	await input.fill(name)
	await page.getByRole("option", { name, exact: true }).click()
	await input.waitFor({ state: "hidden" })
	// The URL updates before the previous page unmounts, and home's map preview has
	// a Totenreich h3 that would pass as the guide heading. A search from any other
	// page has no home heading, so those callers must assert page-only content.
	await page.getByRole("heading", { name: /Unlock the Secrets of/ }).waitFor({ state: "detached" })
}

/**
 * Home has a heading with the same name as every listing, and the URL changes
 * before the listing renders. The listing is open once the home heading is gone.
 */
async function waitForListing(page: Page, heading: string) {
	await page.getByRole("heading", { name: /Unlock the Secrets of/ }).waitFor({ state: "detached" })
	await page.getByRole("heading", { name: heading, exact: true }).waitFor()
}

/** Server HTML accepts the click, but the handler runs only after React attaches. */
async function waitForHydratedButton(page: Page, accessibleName: string) {
	await page.getByRole("button", { name: accessibleName, exact: true }).waitFor()
	await page.waitForFunction(name => {
		const buttons = document.querySelectorAll("button")
		for (const button of buttons) {
			if (button.getAttribute("aria-label") !== name) continue
			return Object.keys(button).some(key => key.startsWith("__react"))
		}
		return false
	}, accessibleName)
}

/** Server HTML accepts the click, but the list opens only after React attaches. */
async function waitForHydratedCombobox(page: Page, placeholder: string) {
	await page.waitForFunction(name => {
		const inputs = document.querySelectorAll("input[role='combobox']")
		for (const input of inputs) {
			if (!(input instanceof HTMLInputElement)) continue
			if (input.placeholder !== name && input.getAttribute("aria-label") !== name) continue
			return Object.keys(input).some(key => key.startsWith("__react"))
		}
		return false
	}, placeholder)
}

async function chooseFilter(page: Page, placeholder: string, optionName: string) {
	await waitForHydratedCombobox(page, placeholder)
	const box = page.getByRole("combobox", { name: placeholder })
	const item = page.locator('[data-slot="combobox-item"]').getByText(optionName, { exact: true })
	await box.click()
	try {
		await item.waitFor({ state: "visible", timeout: 2_000 })
	} catch {
		await box.click()
		await item.waitFor({ state: "visible" })
	}
	await item.click()
	await page.keyboard.press("Escape")
}

async function chooseSelect(page: Page, triggerText: string, optionName: string) {
	await page
		.locator('[data-slot="select-trigger"]')
		.filter({ hasText: triggerText })
		.first()
		.click()
	await page.locator('[data-slot="select-item"]').filter({ hasText: optionName }).first().click()
	await page.keyboard.press("Escape")
}

/** A listing card's title: `CardTitle`, or the map card's `h3`. */
const cardTitleSelector = '[data-slot="card-title"], h3'

/**
 * A listing card's link, found by the card's title. The link has no `aria-label`: its name is
 * the whole card's text, so the title is the stable way to find it.
 */
function cardLink(page: Page, title: string) {
	return page
		.locator("article")
		.filter({ has: page.locator(cardTitleSelector).getByText(title, { exact: true }) })
		.getByRole("link")
}

function firstCardTitle(page: Page) {
	return page.locator("article").filter({ has: page.getByRole("link") }).first().locator(cardTitleSelector)
}

/**
 * The address bar changes before the grid. Filter chips, the sort trigger, and the
 * current page come from search params, so only the cards prove that the list changed.
 */
async function expectFirstCard(page: Page, title: string) {
	await expect(firstCardTitle(page)).toHaveText(title)
}

function viewAllForHeading(page: Page, heading: string): Locator {
	return page
		.getByRole("heading", { name: heading, exact: true })
		.locator("..")
		.getByRole("link", { name: "View All" })
}

async function driveMainQuests(page: Page, dir: string) {
	logStep(dir, "entry=header-nav")
	await shot(page, dir, "01-home.png")
	await clickLink(page, "Go to Main Quests page")
	await waitForListing(page, "Main Quests")
	await shot(page, dir, "02-main-quests-nav.png")
	logStep(dir, `url=${page.url()}`)

	logStep(dir, "entry=home-view-all")
	await goHome(page)
	await viewAllForHeading(page, "Main Quests").click()
	await waitForListing(page, "Main Quests")
	logStep(dir, `url=${page.url()}`)

	logStep(dir, "entry=mobile-nav")
	await goHome(page)
	await page.setViewportSize({ width: 390, height: 844 })
	await page.getByRole("button", { name: "Toggle Nav" }).click()
	// SheetClose renders the route anchor with role="button", so it is not a link.
	const menuItem = page.getByRole("dialog").getByRole("button", { name: "Main Quests", exact: true })
	await menuItem.click()
	await waitForListing(page, "Main Quests")
	await expect(menuItem).toHaveCount(0)
	await shot(page, dir, "03-main-quests-mobile.png")
	logStep(dir, `url=${page.url()}`)
	await page.setViewportSize({ width: 1280, height: 900 })

	logStep(dir, "entry=search")
	await goHome(page)
	await searchAndOpen(page, "Totenreich")
	await page.waitForURL(/\/main-quests\/black-ops-7\/totenreich/)
	await page.getByRole("heading", { name: "Totenreich", exact: true }).waitFor()
	await shot(page, dir, "04-search-totenreich.png")
	logStep(dir, `url=${page.url()}`)

	await clickLink(page, "Go to Main Quests page")
	await waitForListing(page, "Main Quests")
	logStep(dir, "entry=pagination")
	await waitForHydratedButton(page, "Next")
	const firstCard = firstCardTitle(page)
	const pageOneCard = await firstCard.textContent()
	if (!pageOneCard) throw new Error("The first listing card has no title")
	await page.getByRole("button", { name: "Next", exact: true }).click()
	await page.waitForURL(url => url.searchParams.get("page") === "2")
	await expect(page.getByRole("button", { name: "Page 2", exact: true })).toHaveAttribute(
		"aria-current",
		"page",
	)
	await expect(firstCard).not.toHaveText(pageOneCard)
	logStep(dir, `url=${page.url()}`)
	logStep(dir, "entry=filter-and-open-guide")
	await chooseFilter(page, "Filter: Game, Difficulty, Completion Time", "Black Ops 7")
	await page.getByLabel("Black Ops 7", { exact: true }).waitFor()
	await page.waitForURL(/game=.*black-ops-7/)
	await page.waitForURL(url => !url.searchParams.has("page"))
	await expect(page.getByRole("button", { name: "Page 1", exact: true })).toHaveAttribute(
		"aria-current",
		"page",
	)
	await cardLink(page, "Totenreich").waitFor()
	await expect(cardLink(page, "Reckoning")).toHaveCount(0)
	await chooseSelect(page, "Latest", "Oldest")
	await page.waitForURL(/sort=.*oldest/)
	await expectFirstCard(page, "Ashes of the Damned")
	await shot(page, dir, "05-filtered.png")
	logStep(dir, `url=${page.url()}`)
	await cardLink(page, "Totenreich").click()
	await page.waitForURL(/\/main-quests\/black-ops-7\/totenreich/)
	await page.getByRole("heading", { name: "Totenreich", exact: true }).waitFor()
	await shot(page, dir, "06-guide.png")
	await snapshot(page, dir, "06-guide.aria.txt")
	const title = await page.title()
	if (!title.includes("Totenreich Main Quest")) {
		throw new Error(`Guide title was ${title}`)
	}
	logStep(dir, `title=${title}`)
	logStep(dir, `url=${page.url()}`)
	logStep(dir, "entry=guide-contents")
	await page
		.locator("aside")
		.getByRole("link", { name: "Step 2: Obtain the Wunderbarrage Controller", exact: true })
		.click()
	await page.waitForURL(/#step-2-obtain-the-wunderbarrage-controller$/)
	await expect(
		page.getByRole("heading", { name: "Step 2: Obtain the Wunderbarrage Controller", exact: true }),
	).toBeInViewport()
	const contentsToggle = page.locator("aside").getByRole("button", { name: /^On this page/ })
	await contentsToggle.click()
	await expect(contentsToggle).toHaveAttribute("aria-expanded", "false")
	await contentsToggle.click()
	await expect(contentsToggle).toHaveAttribute("aria-expanded", "true")
	logStep(dir, `url=${page.url()}`)

	logStep(dir, "entry=expanded-carousel")
	const carousel = page.locator('[data-slot="carousel"]').first()
	await expect(carousel.getByRole("button", { name: "Next slide" })).toBeEnabled()
	await carousel.getByRole("button", { name: "Next slide" }).click()
	await expect(carousel.getByRole("button", { name: "Slide 2 of 4" })).toHaveAttribute(
		"aria-current",
		"true",
	)
	await shot(page, dir, "07-inline-carousel.png")
	await carousel
		.getByRole("button", {
			name: "Dry Dock - behind the boat in the bottom right corner",
			exact: true,
		})
		.click()
	const dialog = page.getByRole("dialog", { name: "Image carousel", exact: true })
	await expect(dialog.getByRole("button", { name: "Slide 2 of 4" })).toHaveAttribute(
		"aria-current",
		"true",
	)
	await dialog.getByRole("button", { name: "Next slide" }).click()
	await expect(dialog.getByRole("button", { name: "Slide 3 of 4" })).toHaveAttribute(
		"aria-current",
		"true",
	)
	await expect(
		dialog.getByRole("img", {
			name: "War Factory - in the corner just before heading into the admin room",
			exact: true,
		}),
	).toBeInViewport({ ratio: 0.999 })
	await shot(page, dir, "08-expanded-carousel.png")
	await snapshot(page, dir, "08-expanded-carousel.aria.txt")
	await page.keyboard.press("Escape")
	await expect(dialog).not.toBeVisible()
	await expect(carousel.getByRole("button", { name: "Slide 3 of 4" })).toHaveAttribute(
		"aria-current",
		"true",
	)
	await expect(
		carousel.getByRole("button", {
			name: "War Factory - in the corner just before heading into the admin room",
			exact: true,
		}),
	).toBeFocused()
	logStep(dir, `url=${page.url()}`)

	logStep(dir, "entry=standalone-image")
	await page.getByRole("button", { name: "Crane Button", exact: true }).click()
	const imageDialog = page.getByRole("dialog", { name: "Crane Button", exact: true })
	await expect(imageDialog.locator("img")).toBeVisible()
	await expect(imageDialog.getByRole("button", { name: "Next slide" })).toHaveCount(0)
	await shot(page, dir, "09-standalone-image.png")
	await imageDialog.locator("img").click()
	await expect(imageDialog).not.toBeVisible()
	logStep(dir, `url=${page.url()}`)

	logStep(dir, "entry=disk-puzzle-search")
	await searchAndOpen(page, "The Beast from Beyond")
	await page.waitForURL(/\/main-quests\/infinite-warfare\/the-beast-from-beyond/)
	await page.getByRole("group", { name: "Disk symbols" }).waitFor()
	const symbols = page.getByRole("group", { name: "Disk symbols" })
	await symbols.scrollIntoViewIfNeeded()
	await shot(page, dir, "10-disk-puzzle-before.png")
	for (const name of ["Skewed plus", "Three slashes", "Wings and diamond", "Lambda"]) {
		await symbols.getByRole("button", { name, exact: true }).click()
	}
	const result = page.getByText("Insert the disks from left to right.", { exact: true })
	await expect(result).toBeVisible()
	await expect(result.locator("..").locator("li").first().locator(".sr-only")).toHaveText([
		"Three slashes",
		"Wings and diamond",
		"Lambda",
		"Skewed plus",
	])
	await expect(symbols.getByRole("button", { name: "X", exact: true })).toHaveAttribute(
		"aria-disabled",
		"true",
	)
	await shot(page, dir, "11-disk-puzzle-order.png")
	await snapshot(page, dir, "11-disk-puzzle-order.aria.txt")
	await page.getByRole("button", { name: "Reset", exact: true }).click()
	await expect(symbols.locator('[aria-pressed="true"]')).toHaveCount(0)
	await expect(result).not.toBeVisible()
	logStep(dir, `url=${page.url()}`)

	logStep(dir, "entry=pillar-solver-search")
	await searchAndOpen(page, "The Frozen Dawn")
	await page.waitForURL(/\/main-quests\/wwii\/the-frozen-dawn/)
	const blocks = page.getByRole("group", { name: "Pillar blocks" })
	await blocks.waitFor()
	const solver = page.locator('[data-slot="card"]').filter({ has: blocks })
	await expect(solver.getByText("Set the blocks to their in-game facings.")).toBeVisible()
	await blocks.scrollIntoViewIfNeeded()
	await shot(page, dir, "12-pillar-solver-before.png")
	await blocks.getByRole("button", { name: "Block A, facing front" }).click()
	await expect(blocks.getByRole("button", { name: "Block A, facing right" })).toBeVisible()
	await expect(solver.getByRole("listitem")).toHaveText(["Shoot B3×", "Shoot C2×", "Shoot D1×"])
	await shot(page, dir, "13-pillar-solver-shots.png")
	await snapshot(page, dir, "13-pillar-solver-shots.aria.txt")
	await solver.getByRole("button", { name: "Reset", exact: true }).click()
	await expect(blocks.getByRole("button", { name: "Block A, facing front" })).toBeVisible()
	await expect(solver.getByRole("button", { name: "Copy shot counts" })).toHaveCount(0)
	logStep(dir, `url=${page.url()}`)
	logStep(dir, "result=main-quests-ok")
}

async function driveSideQuests(page: Page, dir: string) {
	logStep(dir, "entry=header-nav")
	await clickLink(page, "Go to Side Quests page")
	await waitForListing(page, "Side Quests")
	await shot(page, dir, "01-listing.png")
	logStep(dir, `url=${page.url()}`)
	logStep(dir, "entry=filter")
	await chooseFilter(page, "Filter: Game or Map", "Black Ops 3")
	await page.getByLabel("Black Ops 3", { exact: true }).waitFor()
	await page.waitForURL(/game=.*black-ops-3/)
	await cardLink(page, "Hats & Masks").waitFor()
	await expect(cardLink(page, "Better Box")).toHaveCount(0)
	logStep(dir, "entry=sort-oldest")
	await chooseSelect(page, "Latest", "Oldest")
	await page.waitForURL(/sort=.*oldest/)
	logStep(dir, `url=${page.url()}`)
	logStep(dir, "entry=open-guide")
	await cardLink(page, "Free 500 Points").click()
	await page.waitForURL(/\/side-quests\/black-ops-3\/shadows-of-evil\/free-500-points/)
	await page.getByRole("heading", { name: "Free 500 Points", exact: true }).first().waitFor()
	await shot(page, dir, "02-guide.png")
	await snapshot(page, dir, "02-guide.aria.txt")
	logStep(dir, `url=${page.url()}`)
	logStep(dir, "result=side-quests-ok")
}

function typeSearchValues(url: URL): string[] | null {
	const raw = url.searchParams.get("type")
	if (raw == null) return null

	try {
		const parsed: unknown = JSON.parse(raw)
		if (!Array.isArray(parsed) || !parsed.every(item => typeof item === "string")) return null

		return parsed
	} catch {
		return null
	}
}

function typeSearchIncludes(url: URL, expected: readonly string[]) {
	const values = typeSearchValues(url)
	if (!values || values.length !== expected.length) return false

	return expected.every(value => values.includes(value))
}

async function driveRelics(page: Page, dir: string) {
	logStep(dir, "entry=header-nav")
	await clickLink(page, "Go to Relics page")
	await waitForListing(page, "Cursed Relics")
	await shot(page, dir, "01-listing.png")
	logStep(dir, `url=${page.url()}`)
	logStep(dir, "entry=filter-special")
	await chooseFilter(page, "Filter: Map, Type", "Special")
	await page.getByLabel("Special", { exact: true }).waitFor()
	await page.waitForURL(url => typeSearchIncludes(url, ["special"]))
	const specialCard = cardLink(page, "Mister Peeks Mayhem")
	await specialCard.waitFor()
	await expect(cardLink(page, "Wrestling Belt")).toHaveCount(0)
	await shot(page, dir, "02-special.png")
	await snapshot(page, dir, "02-special.aria.txt")
	logStep(dir, `url=${page.url()}`)
	logStep(dir, "entry=filter-special-and-grim")
	await chooseFilter(page, "Filter: Map, Type", "Grim")
	await page.getByLabel("Grim", { exact: true }).waitFor()
	await page.waitForURL(url => typeSearchIncludes(url, ["grim", "special"]))
	await specialCard.waitFor()
	await cardLink(page, "Lawyer's Pen").waitFor()
	await shot(page, dir, "03-combined.png")
	logStep(dir, `url=${page.url()}`)
	logStep(dir, "entry=filter-type")
	await chooseFilter(page, "Filter: Map, Type", "Special")
	await page.getByLabel("Grim", { exact: true }).waitFor()
	await page.waitForURL(url => typeSearchIncludes(url, ["grim"]))
	await expect(specialCard).toHaveCount(0)
	logStep(dir, `url=${page.url()}`)
	logStep(dir, "entry=open-guide")
	await cardLink(page, "Lawyer's Pen").click()
	await page.waitForURL(/\/relics\/black-ops-7\/lawyers-pen/)
	await page.getByRole("heading", { name: "Lawyer's Pen", exact: true }).waitFor()
	await shot(page, dir, "04-guide.png")
	await snapshot(page, dir, "04-guide.aria.txt")
	logStep(dir, `url=${page.url()}`)
	logStep(dir, "result=relics-ok")
}

async function driveBestiary(page: Page, dir: string) {
	logStep(dir, "entry=header-nav")
	await clickLink(page, "Go to Bestiary page")
	await waitForListing(page, "Bestiary")
	await shot(page, dir, "01-listing.png")
	logStep(dir, `url=${page.url()}`)
	logStep(dir, "entry=filter-boss")
	await chooseFilter(page, "Filter: Type, Speed, Game, Map, or Weakness", "Boss")
	await page.getByLabel("Boss", { exact: true }).waitFor()
	await page.waitForURL(/type=.*boss/)
	logStep(dir, "entry=sort-oldest")
	await chooseSelect(page, "Latest", "Oldest")
	await page.waitForURL(/sort=.*oldest/)
	await expectFirstCard(page, "Avogadro")
	await expect(cardLink(page, "Zombie")).toHaveCount(0)
	await shot(page, dir, "02-filtered.png")
	logStep(dir, `url=${page.url()}`)
	logStep(dir, "entry=open-detail")
	await cardLink(page, "Avogadro").click()
	await page.waitForURL(/\/bestiary\/avogadro/)
	await page.getByText("Avogadro", { exact: true }).first().waitFor()
	await expect(page.getByRole("heading", { name: "Zombie could not be found" })).toHaveCount(0)
	await expect(page.getByRole("heading", { name: "Attacks", exact: true })).toBeVisible()
	await expect(page.getByRole("heading", { name: "Spawn behavior", exact: true })).toBeVisible()
	await expect(page.getByRole("heading", { name: "Combat strategy", exact: true })).toBeVisible()
	await expect(page.getByText("EMP Grenade", { exact: true })).toBeVisible()
	await expect(page.locator("h4")).toHaveText(["Ground Slam", "Lightning Bolts", "Charge"])
	await page.evaluate(() => window.scrollTo(0, 0))
	await shot(page, dir, "03-detail.png")
	await snapshot(page, dir, "03-detail.aria.txt")
	logStep(dir, `url=${page.url()}`)
	logStep(dir, "entry=weaknesses-by-game-search")
	await searchAndOpen(page, "Hellhound")
	await page.waitForURL(/\/bestiary\/hellhound/)
	// Appearances is a timeline, newest game first, with each game's weaknesses when they vary. The
	// Hellhound's seven games fold to four, so World at War only shows once the list is open.
	await page.getByRole("button", { name: "Show all 7 games" }).click()
	const appearance = (game: string) => page.locator("#appearances li").filter({ hasText: game })
	await expect(appearance("World at War")).toBeVisible()
	await expect(appearance("World at War")).not.toContainText("Cryo Freeze")
	await expect(appearance("Black Ops Cold War")).toContainText("Cryo Freeze")
	await shot(page, dir, "04-weaknesses-by-game.png")
	await snapshot(page, dir, "04-weaknesses-by-game.aria.txt")
	logStep(dir, `url=${page.url()}`)
	logStep(dir, "result=bestiary-ok")
}

async function driveMaps(page: Page, dir: string) {
	logStep(dir, "entry=header-nav")
	await clickLink(page, "Go to Maps page")
	await waitForListing(page, "Interactive Maps")
	await shot(page, dir, "01-listing.png")
	logStep(dir, `url=${page.url()}`)
	logStep(dir, "entry=filter-game")
	await chooseFilter(page, "Filter: Game", "Black Ops 6")
	await page.getByLabel("Black Ops 6", { exact: true }).waitFor()
	await page.waitForURL(/game=.*black-ops-6/)
	await expect(cardLink(page, "Totenreich Map")).toHaveCount(0)
	logStep(dir, `url=${page.url()}`)
	logStep(dir, "entry=open-terminus")
	await cardLink(page, "Terminus Map").click()
	await page.waitForURL(/\/maps\/terminus/)
	await page.getByRole("button", { name: "Hide All Markers" }).waitFor()
	await page.waitForFunction(() => {
		const image = document.querySelector(".leaflet-image-layer")
		return image instanceof HTMLImageElement && image.complete && image.naturalWidth > 0
	})
	const markers = page.locator(".leaflet-marker-icon")
	await expect(markers.first()).toBeAttached()
	const markerCount = await markers.count()
	await shot(page, dir, "02-terminus.png")
	logStep(dir, "entry=toggle-markers")
	await page.getByRole("button", { name: "Hide All Markers" }).click()
	await page.waitForURL(/exclude=/)
	await expect(markers).toHaveCount(0)
	await shot(page, dir, "03-markers-hidden.png")
	await snapshot(page, dir, "03-markers-hidden.aria.txt")
	logStep(dir, `url=${page.url()}`)
	await page.getByRole("button", { name: "Show All Markers" }).click()
	await page.waitForURL(url => !url.toString().includes("exclude="))
	await expect(markers).toHaveCount(markerCount)
	await shot(page, dir, "04-markers-restored.png")
	logStep(dir, `markers=0->${markerCount}`)
	logStep(dir, `url=${page.url()}`)
	logStep(dir, "entry=current-map-menu")
	await chooseSelect(page, "Terminus", "Totenreich")
	await page.waitForURL(/\/maps\/totenreich/)
	await expect(page.locator(".leaflet-image-layer")).toHaveAttribute(
		"src",
		/totenreich-eidskallen-layer\.webp$/,
	)
	logStep(dir, `url=${page.url()}`)
	logStep(dir, "entry=switch-layer")
	await chooseSelect(page, "Eidskallen", "Boss Fight Arena")
	await page.waitForURL(/layer=.*boss-fight-arena/)
	await expect(page.locator(".leaflet-image-layer")).toHaveAttribute(
		"src",
		/totenreich-boss-fight-arena-layer\.webp$/,
	)
	await page.waitForFunction(() => {
		const image = document.querySelector(".leaflet-image-layer")
		return image instanceof HTMLImageElement && image.complete && image.naturalWidth > 0
	})
	await expect(
		page.locator('[data-slot="select-trigger"]').filter({ hasText: "Boss Fight Arena" }),
	).toBeVisible()
	await shot(page, dir, "05-totenreich-layer.png")
	await snapshot(page, dir, "05-totenreich-layer.aria.txt")
	logStep(dir, `url=${page.url()}`)
	logStep(dir, "entry=map-settings")
	await page
		.getByRole("button", { name: "Map Settings. Keyboard Shortcut: ?", exact: true })
		.click()
	const settingsDialog = page.getByRole("dialog", { name: "Interactive Map Settings", exact: true })
	await settingsDialog.getByRole("switch", { name: "Disable Zoom Animation", exact: true }).click()
	await expect(
		settingsDialog.getByRole("switch", { name: "Disable Zoom Animation", exact: true }),
	).toBeChecked()
	await shot(page, dir, "06-map-settings.png")
	await snapshot(page, dir, "06-map-settings.aria.txt")
	await settingsDialog.getByRole("button", { name: "Save", exact: true }).click()
	await expect(settingsDialog).not.toBeVisible()
	await page.reload({ waitUntil: "domcontentloaded" })
	await page
		.getByRole("button", { name: "Map Settings. Keyboard Shortcut: ?", exact: true })
		.click()
	await expect(
		settingsDialog.getByRole("switch", { name: "Disable Zoom Animation", exact: true }),
	).toBeChecked()
	await settingsDialog.getByRole("button", { name: "Cancel", exact: true }).click()
	logStep(dir, `url=${page.url()}`)
	logStep(dir, "result=maps-ok")
}

async function drive(feature: Feature) {
	const meta = loadMeta()
	if (!isAlive(meta.pid) || !ownsListenPort(meta.pid, meta.port)) {
		fail(`Run ${meta.runId} is not healthy. Run doctor before drive.`)
	}
	const dir = featureDir(evidenceDir(meta.runId), feature)
	writeFileSync(join(dir, "steps.log"), "")
	logStep(dir, `feature=${feature}`)
	logStep(dir, `baseUrl=${meta.baseUrl}`)
	const session = await openPage(meta.baseUrl)
	let failure: string | null = null
	try {
		switch (feature) {
			case "main-quests":
				await driveMainQuests(session.page, dir)
				break
			case "side-quests":
				await driveSideQuests(session.page, dir)
				break
			case "relics":
				await driveRelics(session.page, dir)
				break
			case "bestiary":
				await driveBestiary(session.page, dir)
				break
			case "maps":
				await driveMaps(session.page, dir)
				break
			default: {
				const unreachable: never = feature
				failure = `Unhandled feature ${unreachable}`
			}
		}
	} catch (error) {
		failure = error instanceof Error ? error.message : "drive failed"
		await shot(session.page, dir, "failure.png").catch(() => undefined)
		await snapshot(session.page, dir, "failure.aria.txt").catch(() => undefined)
		logStep(dir, `error=${failure}`)
	} finally {
		await session.browser.close()
	}
	if (failure) fail(failure)
	console.log(`evidence=${dir}`)
}

function parseCommand(value: string | undefined): CommandName {
	switch (value) {
		case "launch":
		case "doctor":
		case "drive":
		case "cleanup":
			return value
		default:
			fail(
				"Usage: codz-verify.ts <launch|doctor|drive|cleanup> [main-quests|side-quests|relics|bestiary|maps]",
			)
	}
}

const command = parseCommand(process.argv[2])
switch (command) {
	case "launch":
		await launch()
		break
	case "doctor":
		await doctor()
		break
	case "drive":
		await drive(parseFeature(process.argv[3]))
		break
	case "cleanup":
		await cleanup()
		break
	default: {
		const unreachable: never = command
		fail(`Unhandled command ${unreachable}`)
	}
}
