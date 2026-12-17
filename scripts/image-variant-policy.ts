import { HashSet, Array as Arr, String as Str, Predicate } from "effect"
import { VARIANT_WIDTHS_LIST, type VariantWidth } from "@/utils/images/image-variant-paths"
/** Top-level `public/` dirs that skip responsive width variants during optimization. */

export const NO_VARIANT_CATEGORIES = HashSet.make(
	"ammo-mods",
	"augments",
	"elixirs",
	"fate-and-fortune-cards",
	"field-upgrades",
	"gobblegums",
	"icons",
	"map-tiles",
	"opengraph-images",
	"perks",
	"relics",
)

/**
 * Top-level `public/` dirs omitted from `image-paths.gen.ts` union types.
 * `content` still gets variants: their widths go to `content-image-widths.gen.ts` and paths are typed via `content-paths.gen.ts`.
 */
export const EXCLUDED_FROM_IMAGE_PATH_TYPES = HashSet.make(
	"content",
	"map-tiles",
	"opengraph-images",
)

export function getCategoryFromRelativePath(relativePath: string): string | null {
	const segment = Str.split(relativePath, "/")[0]

	return Predicate.isNotNullish(segment) &&
		Predicate.isTruthy(segment) &&
		!Str.includes(".")(segment)
		? segment
		: null
}

export function shouldGenerateVariants(category: string | null): boolean {
	if (Predicate.isNull(category)) return true

	return !HashSet.has(NO_VARIANT_CATEGORIES, category)
}

export function getVariantWidths({
	sourceWidth,
	category,
}: {
	sourceWidth: number
	category: string | null
}): readonly VariantWidth[] {
	return Arr.filter(
		VARIANT_WIDTHS_LIST,
		width => sourceWidth > width && (category !== "content" || width !== 384),
	)
}

export function variantFileName(baseName: string, width: VariantWidth): string {
	return `${baseName}-${width}.webp`
}
