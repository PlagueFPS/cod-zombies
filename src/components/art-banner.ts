import type { ImagePaths } from "@/types/generated/image-paths.gen"
import type { Html } from "effect/ui/html"
import { cn } from "cn"
import { IconImage } from "@/components/icons/icon-image"

type BannerFit = "icon" | "wide" | "portrait" | "portrait-center"

interface ArtBannerOptions {
	readonly image: ImagePaths
	readonly alt: string
	/** A `from-*` color for the glow behind the image, such as `from-tier-rare/25`. */
	readonly glow: string
	readonly fit?: BannerFit
}

/**
 * The image across the top of a card. `icon` centers square art, `wide` fits a weapon, and `portrait`
 * crops character art from the top, or from the middle with `portrait-center`.
 */
export const ArtBanner = <M>(h: Html.H<M>, { image, alt, glow, fit = "icon" }: ArtBannerOptions) =>
	h.div
		.class(
			cn(
				"relative grid shrink-0 place-items-center overflow-hidden bg-muted/40",
				// Shorter on short screens, such as a phone held sideways, so the card fits.
				fit === "portrait" || fit === "portrait-center"
					? "h-36"
					: "h-28 [@media(max-height:30rem)]:h-20",
			),
		)
		.children(
			h.div
				.class(cn("absolute inset-0 bg-radial-[at_50%_60%] to-transparent to-70%", glow))
				.attr("aria-hidden", "true"),
			IconImage(h, {
				image,
				alt,
				width: fit === "icon" ? 80 : 320,
				height: fit === "icon" ? 80 : 144,
				sizes: fit === "icon" ? "80px" : "320px",
				class: cn({
					"relative size-20 object-contain [@media(max-height:30rem)]:size-14": fit === "icon",
					"relative max-h-20 w-auto max-w-[85%] object-contain [@media(max-height:30rem)]:max-h-14":
						fit === "wide",
					// Pinned to the banner's box: in the grid, the image would grow to its own height and
					// be clipped from the top, whatever its object position.
					"absolute inset-0 size-full object-cover object-top": fit === "portrait",
					"absolute inset-0 size-full object-cover object-center": fit === "portrait-center",
				}),
			}),
		)
