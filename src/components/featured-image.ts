import type { Html } from "effect/ui/html"
import { cn } from "cn"
import { Array as Arr } from "effect"
import { Image, type ImageOptions } from "@/components/image"

export interface FeaturedImageOptions extends Omit<ImageOptions, "src"> {
	readonly image: `/${string}`
	readonly caption?: string | undefined
	readonly figureClass?: string | undefined
	/** Alternate files the browser picks from by media query. */
	readonly sources?: ReadonlyArray<{ readonly media?: string; readonly srcSet: string }> | undefined
}

/**
 * An image with a spinner in its place while it is slow to load, and a placeholder when it can't.
 */
export const FeaturedImage = <M>(
	h: Html.H<M>,
	{ image, caption, figureClass, sources, class: className, ...options }: FeaturedImageOptions,
) => {
	const img = Image(h, {
		...options,
		src: image,
		class: cn(
			"relative flex aspect-video h-full w-full items-center justify-center data-[load=failed]:hidden",
			className,
		),
	})

	return h.figure
		.class(
			cn(
				"group/figure relative m-0 flex h-full w-full flex-col items-center justify-center",
				figureClass,
			),
		)
		.children(
			sources === undefined
				? img
				: h.picture
						.class(cn("contents"))
						.children(
							...Arr.map(sources, ({ media, srcSet }) =>
								h.source.key(media ?? srcSet).attrs({ media, srcset: srcSet }),
							),
							img,
						),
			h.div
				.class(
					cn(
						"absolute inset-0 flex items-center justify-center rounded-lg border",
						// Most images load before the delay is over, and then it never shows.
						"invisible opacity-0 transition-[opacity,visibility] duration-200 in-data-js:group-not-data-load/figure:visible in-data-js:group-not-data-load/figure:opacity-100 in-data-js:group-not-data-load/figure:delay-400 in-data-js:group-not-data-load/figure:starting:opacity-0",
					),
				)
				.attr("aria-hidden", "true")
				.children(
					h.div.class(
						cn(
							"size-16 rounded-full border-[6px] border-border border-r-transparent in-data-js:group-not-data-load/figure:animate-spin",
						),
					),
				),
			h.div
				.class(
					cn(
						"hidden aspect-video h-auto w-full bg-[url(/article-img-placeholder.jpg)] bg-cover bg-center group-data-[load=failed]/figure:block",
						className,
					),
				)
				.attr("aria-hidden", "true"),
			caption !== undefined &&
				h.figcaption
					.class(
						cn("mt-2 mb-4 flex w-auto items-center justify-center px-4 font-medium italic xl:px-8"),
					)
					.children(caption),
		)
}
