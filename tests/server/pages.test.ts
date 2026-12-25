import { HttpRouter } from "effect/http"
import { afterAll, describe, expect, test } from "vite-plus/test"
import { pagesIn } from "@/server/pages"

const { handler, dispose } = HttpRouter.toWebHandler(
	pagesIn(({ head, html }) => head + html),
	{ disableLogger: true },
)

afterAll(dispose)

const get = (path: string, cookie = "") =>
	handler(new Request(`https://example.com${path}`, { headers: { cookie } }))

describe("a map's sidebar on the server", () => {
	/** A closed sidebar is inert, as it only sits out of sight. */
	const isClosed = async (path: string, cookie?: string) =>
		/<aside[^>]*\sinert/.test(await (await get(path, cookie)).text())

	test("is drawn as the reader's cookie says", async () => {
		expect(await isClosed("/maps/terminus", "theme=dark; sidebar_state=false")).toBe(true)
		expect(await isClosed("/maps/terminus", "sidebar_state=true")).toBe(false)
		expect(await isClosed("/maps/terminus")).toBe(false)
	})

	test("is each reader's own, whoever else asks at the same time", async () => {
		expect(
			await Promise.all([
				isClosed("/maps/terminus", "sidebar_state=false"),
				isClosed("/maps/terminus"),
			]),
		).toEqual([true, false])
		expect((await get("/maps/terminus")).headers.get("cache-control")).toContain("private")
	})
})

describe("how the server answers an address", () => {
	test.each([
		["/main-quests/foo/terminus?ref=share", 308, "/main-quests/black-ops-6/terminus?ref=share"],
		["/relics/", 301, "/relics"],
		["/Bestiary?type=boss&ref=Share", 308, "/bestiary?type=boss&ref=Share"],
		["/Maps/Terminus", 308, "/maps/terminus"],
		["/Bestiary/NOBODY%C5%8D", 308, "/bestiary/nobody%C5%8D"],
		["//Example.com/nothing", 301, "/Example.com/nothing"],
		["/relics?page=0&map=x&ref=share", 302, "/relics?map=x&ref=share"],
	])("%s is a %i to %s", async (path, status, location) => {
		const response = await get(path)

		expect(response.status).toBe(status)
		expect(response.headers.get("location")).toBe(location)
	})

	test.each([
		["/nothing-here", 404],
		["/Nothing-Here", 404],
		["/bestiary/%C5%8D", 404],
		["/bestiary/nobody", 404],
		["/maps/nowhere", 404],
		["/maps/terminus?layer=attic", 404],
		["/maps/terminus", 200],
	])("%s is a %i", async (path, status) => {
		expect((await get(path)).status).toBe(status)
	})

	test("lets only listings stay in the edge cache", async () => {
		const edge = async (path: string) =>
			(await get(path)).headers.get("cloudflare-cdn-cache-control")

		expect(await edge("/relics?page=2")).toContain("max-age=31536000")
		expect(await edge("/maps/terminus")).toBeNull()
	})
})

test("formats page titles and social titles with Head.titleTemplate", async () => {
	const home = await (await get("/")).text()
	expect(home).toContain("<title data-eui>Call of Duty: Zombies Guides</title>")
	expect(home).toContain('property="og:title" content="Call of Duty: Zombies Guides"')
	expect(home).toContain('name="twitter:title" content="Call of Duty: Zombies Guides"')

	const relics = await (await get("/relics")).text()
	expect(relics).toContain("<title data-eui>Cursed Relics - Call of Duty: Zombies Guides</title>")
	expect(relics).toContain(
		'property="og:title" content="Cursed Relics - Call of Duty: Zombies Guides"',
	)
	expect(relics).toContain(
		'name="twitter:title" content="Cursed Relics - Call of Duty: Zombies Guides"',
	)

	const notFound = await (await get("/nothing-here")).text()
	expect(notFound).toContain(
		"<title data-eui>Page not found - Call of Duty: Zombies Guides</title>",
	)
	expect(notFound).not.toContain('property="og:title"')
})
