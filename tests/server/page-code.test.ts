import { Option } from "effect"
import { expect, test } from "vite-plus/test"
import { AppRoute } from "@/routes"
import { preloadPageCode } from "@/server/page-code"

const home = AppRoute.cases.Home.make({})

test("lists each file of a page once", async () => {
	const script = await preloadPageCode(
		{
			entry: ["assets/shared.js"],
			"src/pages/home.ts": ["assets/home.js", "assets/shared.js"],
			"src/pages/map.ts": ["assets/map.js"],
		},
		home,
		Option.none(),
	)

	expect(script).toContain('"assets/shared.js,assets/home.js"')
})

test("adds nothing in dev, where no files are built", async () => {
	expect(await preloadPageCode({}, home, Option.none())).toBe("")
})

test("refuses a page whose module the build doesn't have", async () => {
	await expect(preloadPageCode({ entry: [] }, home, Option.none())).rejects.toThrow(
		"src/pages/home.ts",
	)
})
