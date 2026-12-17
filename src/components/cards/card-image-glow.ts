import type { Styled } from "@/types/ui"
import type { Html } from "effect/ui/html"
import { cn } from "cn"
import { Array as Arr } from "effect"
import { getImageVariants } from "@/utils/images/generate-img-attrs"
import { variantWebPath } from "@/utils/images/image-variant-paths"

/** A dark-mode glow drawn as a CSS background, which downloads nothing in light mode. An image without a 384px variant uses its source. */
export const CardImageGlow = <M>(
	h: Html.H<M>,
	{ src, class: className }: Styled & { readonly src: string },
) => {
	const hasSmallVariant = Arr.contains(getImageVariants(src)?.widths ?? [], 384)
	const glowSrc = hasSmallVariant ? variantWebPath(src, 384) : src

	return h.div
		.class(
			cn(
				"pointer-events-none absolute inset-0 z-10 hidden h-full w-full bg-cover bg-center opacity-25 blur-2xl dark:block",
				className,
			),
		)
		.style({ backgroundImage: `url('${glowSrc}')` })
		.attr("aria-hidden", "true")
}
