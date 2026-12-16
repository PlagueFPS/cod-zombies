import { Array as Arr, Predicate, Record as Rec } from "effect"
import { IMAGE_VARIANTS } from "@/types/generated/image-variants.gen"
import {
	contentImageVariants,
	variantWebPath,
	type ImageVariantMetadata,
} from "@/utils/images/image-variant-paths"

export interface GenImgAttrs {
	src: string
	srcSet: string | undefined
	sizes: string | undefined
}

export type ImageVariantTable = {
	readonly [src: string]: ImageVariantMetadata
}

/** Variants of an image outside `/content`. */
export function getImageVariants(
	src: string,
	imageVariants: ImageVariantTable = IMAGE_VARIANTS,
): ImageVariantMetadata | undefined {
	return Rec.get(imageVariants, src).valueOrUndefined
}

/** Variants of a guide image, whose source width `remarkContentImageWidth` adds at build time. */
export function getGuideImageVariants(
	src: string,
	sourceWidth: number | undefined,
): ImageVariantMetadata | undefined {
	return Predicate.isUndefined(sourceWidth)
		? getImageVariants(src)
		: contentImageVariants(sourceWidth)
}

export function generateImgAttrs(
	src: string,
	sizes?: string,
	variants: ImageVariantMetadata | undefined = getImageVariants(src),
): GenImgAttrs {
	if (Predicate.isUndefined(variants) || variants.widths.length === 0) {
		return { src, srcSet: undefined, sizes }
	}

	const candidates = Arr.flatMap(variants.widths, width =>
		width === variants.sourceWidth ? [] : [`${variantWebPath(src, width)} ${width}w`],
	)

	candidates.push(`${src} ${variants.sourceWidth}w`)

	return {
		sizes,
		srcSet: Arr.join(candidates, ", "),
		src,
	}
}
