import type { Html } from "effect/ui/html"
import { cn } from "cn"
import { Array as Arr } from "effect"
import { Image, type ImageOptions } from "@/components/image"
import { LoadState } from "@/components/load-state"

export interface FeaturedImageOptions extends Omit<ImageOptions, "src"> {
	readonly image: `/${string}`
	readonly caption?: string | undefined
	readonly figureClass?: string | undefined
	/** Alternate files the browser picks from by media query. */
	readonly sources?: ReadonlyArray<{ readonly media?: string; readonly srcSet: string }> | undefined
}

/** An image that fades in over a spinner, with a placeholder in its place when it can't load. */
export const FeaturedImage = <M>(
	h: Html.H<M>,
	{ image, caption, figureClass, sources, class: className, ...options }: FeaturedImageOptions,
) => {
	const img = Image(h, {
		...options,
		src: image,
		class: cn(
			"relative flex aspect-video h-full w-full items-center justify-center data-[load=failed]:hidden data-[load=loaded]:animate-fade-in data-[load=pending]:opacity-0",
			className,
		),
	}).onMount(LoadState({ fade: options.loading !== "eager" }))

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
						.class("contents")
						.children(
							...Arr.map(sources, ({ media, srcSet }) =>
								h.source.key(media ?? srcSet).attrs({ media, srcset: srcSet }),
							),
							img,
						),
			h.div
				.class(
					"absolute inset-0 hidden items-center justify-center rounded-lg border group-has-data-[load=loaded]/figure:flex group-has-data-[load=loaded]/figure:animate-fade-out group-has-data-[load=pending]/figure:flex",
				)
				.attr("aria-hidden", "true")
				.children(
					h.div.class(
						"size-16 animate-spin rounded-full border-[6px] border-border border-r-transparent",
					),
				),
			h.div
				.class(
					cn(
						"hidden aspect-video h-auto w-full bg-[url(/article-img-placeholder.jpg)] bg-cover bg-center group-has-data-[load=failed]/figure:block",
						className,
					),
				)
				.attr("aria-hidden", "true"),
			caption !== undefined &&
				h.figcaption
					.class(
						"mt-2 mb-4 flex w-auto items-center justify-center px-4 font-medium italic xl:px-8",
					)
					.children(caption),
		)
}
