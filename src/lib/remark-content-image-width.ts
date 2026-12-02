import type { Program } from "estree-jsx"
import type { Root } from "mdast"
import type { MdxJsxAttribute } from "mdast-util-mdx-jsx"
import { parse } from "acorn"
import { Array as Arr, Option, Predicate, Record as Rec } from "effect"
import { visit } from "unist-util-visit"
import { CONTENT_IMAGE_WIDTHS } from "../types/generated/content-image-widths.gen"
/** Uses a relative import because `vite.config.ts` loads this file without the `@/` alias. */

export type ContentImageWidths = { readonly [src: string]: number }

function sourceWidthAttribute(width: number): MdxJsxAttribute {
	const value = String(width)
	// SAFETY: acorn `sourceType: "module"` yields an ESTree Program for this numeric literal.
	const estree = parse(value, { ecmaVersion: "latest", sourceType: "module" }) as Program

	return {
		type: "mdxJsxAttribute",
		name: "sourceWidth",
		value: { type: "mdxJsxAttributeValueExpression", value, data: { estree } },
	}
}

/**
 * Adds `sourceWidth` to every `<RichImage>` that has responsive variants, so a guide ships the widths
 * of its own images instead of the widths of every guide image on the site.
 */
export function remarkContentImageWidth(widths: ContentImageWidths = CONTENT_IMAGE_WIDTHS) {
	return (tree: Root) => {
		visit(tree, ["mdxJsxFlowElement", "mdxJsxTextElement"], node => {
			if (
				(node.type !== "mdxJsxFlowElement" && node.type !== "mdxJsxTextElement") ||
				node.name !== "RichImage"
			)
				return

			const width = Arr.findFirst(
				node.attributes,
				attribute => attribute.type === "mdxJsxAttribute" && attribute.name === "image",
			).pipe(
				Option.map(attribute => attribute.value),
				Option.filter(Predicate.isString),
				Option.flatMap(image => Rec.get(widths, image)),
			)

			if (Option.isSome(width)) node.attributes.push(sourceWidthAttribute(width.value))
		})
	}
}
