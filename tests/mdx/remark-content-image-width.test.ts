import { compile } from "@mdx-js/mdx"
import { String as Str } from "effect"
import { describe, expect, test } from "vite-plus/test"
import { remarkContentImageWidth } from "@/lib/remark-content-image-width"

const widths = { "/content/map/shot.webp": 1773 }

const compileMdx = async (source: string) =>
	String(await compile(source, { remarkPlugins: [[remarkContentImageWidth, widths]], jsx: true }))

describe("remarkContentImageWidth", () => {
	test("adds the source width to block and inline rich images", async () => {
		const output = await compileMdx(
			`<RichImage image="/content/map/shot.webp" caption="Shot" />

Take the <RichImage image="/content/map/shot.webp">shot</RichImage> now.`,
		)

		expect(Str.split(output, "sourceWidth={1773}")).toHaveLength(3)
	})

	test("leaves images without variants and other components unchanged", async () => {
		const output = await compileMdx(
			`<RichImage image="/content/map/small.webp" caption="Small" />

<Other image="/content/map/shot.webp" />`,
		)

		expect(output).not.toContain("sourceWidth")
	})
})
