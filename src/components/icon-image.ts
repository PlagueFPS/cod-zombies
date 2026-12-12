import type { ImagePaths } from "@/types/generated/image-paths.gen"
import type { Html } from "effect/ui/html"
import { cn } from "cn"
import { Image, type ImageOptions } from "@/components/image"
import { LoadState } from "@/components/load-state"

export interface IconImageOptions extends Omit<ImageOptions, "src"> {
	readonly image: ImagePaths
}

/** A small game icon, which disappears when it can't load. */
export const IconImage = <M>(
	h: Html.H<M>,
	{ image, class: className, ...options }: IconImageOptions,
) =>
	Image(h, {
		...options,
		src: image,
		class: cn(
			"flex h-auto w-full items-center justify-center data-[load=failed]:hidden",
			className,
		),
	}).onMount(LoadState({ fade: false }))
