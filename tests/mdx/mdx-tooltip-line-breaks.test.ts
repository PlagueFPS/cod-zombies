import type { RootContent } from "mdast"
import { Array as Arr, Predicate } from "effect"
import remarkMdx from "remark-mdx"
import remarkParse from "remark-parse"
import { unified } from "unified"
import { describe, expect, test } from "vite-plus/test"
import { loadMdxCorpus } from "@/tests/mdx/mdx-link-validation"

const TOOLTIP_COMPONENTS = new Set([
	"AmmoModTooltip",
	"AugmentTooltip",
	"ElixirTooltip",
	"FateAndFortuneCardTooltip",
	"FieldUpgradeTooltip",
	"GobblegumTooltip",
	"PerkTooltip",
	"WeaponBuildTooltip",
	"ZombieTooltip",
])

const mdxParser = unified().use(remarkParse).use(remarkMdx)

function isTooltipName(name: string | null | undefined): name is string {
	return Predicate.isString(name) && TOOLTIP_COMPONENTS.has(name)
}

function collectTooltipLineBreaks(
	children: ReadonlyArray<RootContent>,
	parentType: string,
	label: string,
	messages: string[],
): void {
	for (let index = 0; index < children.length; index++) {
		const child = children[index]

		if (Predicate.isUndefined(child)) continue

		const prev = index > 0 ? children[index - 1] : undefined

		if (
			child.type === "mdxJsxFlowElement" &&
			isTooltipName(child.name) &&
			parentType !== "listItem"
		) {
			const line = child.position?.start.line ?? 0
			messages.push(`${label}:${line} <${child.name} /> is parsed as a block element`)
		}

		if (
			child.type === "paragraph" &&
			prev?.type === "paragraph" &&
			(parentType === "root" || parentType === "blockquote")
		) {
			const first = child.children[0]

			if (first?.type === "mdxJsxTextElement" && isTooltipName(first.name)) {
				const line = child.position?.start.line ?? 0
				messages.push(
					`${label}:${line} paragraph starts with <${first.name} /> immediately after another paragraph`,
				)
			}
		}

		if ("children" in child && Arr.isArray(child.children)) {
			collectTooltipLineBreaks(child.children, child.type, label, messages)
		}
	}
}

function mdxTooltipLineBreakMessages(label: string, content: string): string[] {
	const tree = mdxParser.parse(content)
	const messages: string[] = []
	collectTooltipLineBreaks(tree.children, tree.type, label, messages)

	return messages
}

describe("mdxTooltipLineBreakMessages", () => {
	test("accepts inline tooltips within a single paragraph and in tight lists", () => {
		const content = Arr.join(
			[
				'Bait the <ZombieTooltip zombieKey="shadow-werewolf" /> into the green square.',
				"",
				'- <PerkTooltip perkKey="juggernog" />',
				'- <AugmentTooltip augmentKey="double-standard" /> major augment for',
				'  <PerkTooltip perkKey="double-tap" game="black-ops-6" />',
			],
			"\n",
		)

		expect(mdxTooltipLineBreakMessages("a.mdx", content)).toEqual([])
	})

	test("reports a paragraph split before a tooltip", () => {
		const content = Arr.join(
			[
				"Stand in the circle and get the",
				"",
				'<ZombieTooltip zombieKey="shadow-werewolf" /> to charge at you.',
			],
			"\n",
		)

		expect(mdxTooltipLineBreakMessages("a.mdx", content)).toEqual([
			"a.mdx:3 paragraph starts with <ZombieTooltip /> immediately after another paragraph",
		])
	})

	test("reports a blockquote split before a tooltip", () => {
		const content = Arr.join(
			["> Bring", ">", '> <FieldUpgradeTooltip fieldUpgradeKey="aether-shroud" /> for this step.'],
			"\n",
		)

		expect(mdxTooltipLineBreakMessages("a.mdx", content)).toEqual([
			"a.mdx:3 paragraph starts with <FieldUpgradeTooltip /> immediately after another paragraph",
		])
	})

	test("reports a tooltip parsed as a standalone block element in prose", () => {
		const content = Arr.join(
			[
				"Picking up a piece spawns three",
				"",
				'<ZombieTooltip zombieKey="scout" />',
				"s. Below are the locations:",
			],
			"\n",
		)

		expect(mdxTooltipLineBreakMessages("a.mdx", content)).toEqual([
			"a.mdx:3 <ZombieTooltip /> is parsed as a block element",
		])
	})
})

describe("MDX tooltip line breaks", () => {
	test("no MDX file has unintentional line breaks around inline tooltips", () => {
		expect(
			Arr.flatMap(loadMdxCorpus(), file => mdxTooltipLineBreakMessages(file.label, file.content)),
		).toEqual([])
	})
})
