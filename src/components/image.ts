import type { ImageVariantMetadata } from "@/lib/image-variant-paths"
import type { Styled } from "@/types/styled"
import type { Html } from "effect/ui/html"
import { LoadState } from "@/components/load-state"
import { generateImgAttrs } from "@/lib/generate-img-attrs"

export interface ImageOptions extends Styled {
	/** A path under `public`, or an external URL. */
	readonly src: string
	/** Empty for a decorative image. */
	readonly alt: string
	readonly width: number
	readonly height: number
	/** How wide the image is drawn, which picks its file from the generated `srcset`. */
	readonly sizes?: string | undefined
	/** Responsive variants of `src`. Looked up by `src` when not provided. */
	readonly variants?: ImageVariantMetadata | undefined
	/** `eager` for an image on the first screen. @default "lazy" */
	readonly loading?: "lazy" | "eager" | undefined
	readonly fetchPriority?: "high" | undefined
	/** Off for an image that is on every page, which would fade again on each. @default true */
	readonly fade?: boolean | undefined
}

/**
 * An image with a `srcset` of its generated variants, which loads when it nears the screen and then
 * fades in. One that can't load has `data-load="failed"`.
 */
export const Image = <M>(h: Html.H<M>, options: ImageOptions) => {
	const { src, srcSet, sizes } = generateImgAttrs(options.src, options.sizes, options.variants)

	const image = h.img.class(options.class ?? "").attrs({
		"data-fade": options.fade === false ? undefined : "",
		// Before `src`, so the browser has read it by the time it starts the request.
		loading: options.loading ?? "lazy",
		fetchpriority: options.fetchPriority,
		width: String(options.width),
		height: String(options.height),
		decoding: "async",
		sizes,
		srcset: srcSet,
		src,
		alt: options.alt,
	})

	return image.onMount(LoadState())
}
