import { Array as Arr } from "effect"
import { describe, expect, test } from "vite-plus/test"
import { mdxComponentNameMessages } from "@/tests/mdx/mdx-components"
import { loadMdxCorpus } from "@/tests/mdx/mdx-link-validation"

describe("mdxComponentNameMessages", () => {
	test("accepts a component under its own name", () => {
		const content =
			'import YouTubeEmbed from "@/components/youtube-embed"\n\n<YouTubeEmbed videoLink="x" />'

		expect(mdxComponentNameMessages("a.mdx", content)).toEqual([])
	})

	test("reports an alias of a component", () => {
		const content =
			'import YoutubEmbed from "@/components/youtube-embed"\n\n<YoutubEmbed videoLink="x" />'

		expect(mdxComponentNameMessages("a.mdx", content)).toEqual([
			'a.mdx imports YoutubEmbed from "@/components/youtube-embed", which exports YouTubeEmbed',
		])
	})

	test("reports unknown components, including inside table cells", () => {
		const content = "| A |\n| - |\n| <PerkToltip perkKey='juggernog' /> |"

		expect(mdxComponentNameMessages("a.mdx", content)).toEqual([
			"a.mdx uses <PerkToltip> without importing it",
		])
	})
})

describe("MDX component names", () => {
	test("every component is imported under the one name it is declared with", () => {
		expect(
			Arr.flatMap(loadMdxCorpus(), file => mdxComponentNameMessages(file.label, file.content)),
		).toEqual([])
	})
})
