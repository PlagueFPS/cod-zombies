import type { MarkerCategory } from "@/map-configs/markers"
import type { Place } from "@/map/places"
import type { Html } from "effect/ui/html"
import { cn } from "cn"
import { Popover } from "effect/ui/kit"
import { X } from "lucide"
import { ArtBanner } from "@/components/art-banner"
import { tagBaseClassName } from "@/components/custom-badges"
import { Icon } from "@/components/icon"
import { MarkerCategoryTag } from "@/components/marker-category"
import { Button } from "@/components/ui/button"
import { classTable } from "@/lib/class-table"
import { POPUP_ID } from "@/map/drive-map"
import { iconOf } from "@/map/places"

/** The glow behind a popup's image, in its category's color. */
const markerGlow = classTable({
	general: "from-marker-general/25",
	equipment: "from-marker-equipment/25",
	upgrades: "from-marker-upgrades/25",
	objectives: "from-marker-objectives/25",
	transportation: "from-marker-transportation/25",
	intel: "from-marker-intel/25",
} satisfies Record<MarkerCategory, string>)

interface MarkerPopupOptions<M> {
	/** The marker it's open for, or null while it's closed. */
	readonly place: Place | null
	readonly isAnimated: boolean
	readonly onOpen: (key: string | null) => M
	readonly onClose: M
}

/** As the map's own data writes it, so a reader can name the exact marker in their feedback. */
const coordinate = (share: number) => share.toFixed(3)

/**
 * A marker's popup, built like a guide's tip: its icon, its category, its name and what it's for, over
 * the area it's in and its place on the map's image.
 */
export const MarkerPopup = <M>(
	h: Html.H<M>,
	{ place, isAnimated, onOpen, onClose }: MarkerPopupOptions<M>,
) =>
	Popover(h, {
		key: "popup",
		props: {
			open: place !== null,
			id: POPUP_ID,
			triggerId: place?.key ?? null,
			side: "top",
			sideOffset: 10,
			// A popup for a marker that is off the screen must not make the page scroll.
			positionMethod: "fixed",
			// Clear of the site's header.
			collisionPadding: { top: 72, right: 8, bottom: 8, left: 8 },
		},
		onEmit: {
			RequestedOpen: ({ triggerId }) => onOpen(triggerId),
			RequestedClose: () => onClose,
			Settled: () => undefined,
		},
		view: popover =>
			h.div.class("contents").children(
				popover.portal(h.div.class("popup-layer"))?.children(
					popover.positioner(h.div.class("z-40 data-anchor-hidden:invisible")).children(
						popover
							.popup(
								h.div.class(
									cn(
										// Narrower on phones, to stay clear of the controls at the right edge.
										"relative w-[min(20rem,calc(100vw-7.75rem))] origin-(--transform-origin) rounded-xl bg-popover text-popover-foreground shadow-lg ring-1 ring-foreground/10 outline-none",
										{
											"duration-150 ease-out data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95 data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 motion-reduce:data-closed:zoom-out-100 motion-reduce:data-open:zoom-in-100":
												isAnimated,
										},
									),
								),
							)
							.children(
								popover.arrow(
									h.div.class(
										"size-3 rotate-45 bg-popover ring-1 ring-foreground/10 data-[side=bottom]:-top-1.5 data-[side=left]:-right-1.5 data-[side=right]:-left-1.5 data-[side=top]:-bottom-1.5",
									),
								),
								place !== null &&
									h.div
										.class("relative flex flex-col overflow-hidden rounded-xl bg-popover")
										.children(
											ArtBanner(h, {
												image: iconOf(place.marker),
												alt: "",
												glow: markerGlow[place.marker.category],
											}),
											h.div.class("flex flex-col gap-1.5 px-4 pt-3").children(
												MarkerCategoryTag(h, {
													category: place.marker.category,
													class: "self-start",
												}),
												popover
													.title(h.h2.class("text-lg leading-tight font-semibold text-balance"))
													.children(place.title),
											),
											popover
												.description(
													h.p.class("px-4 pt-3 pb-4 text-[13px] leading-5 text-foreground/80"),
												)
												.children(place.description),
											h.div
												.class(
													"flex flex-wrap items-center gap-x-2 gap-y-1 border-t border-foreground/10 px-4 py-2",
												)
												.children(
													// Area names are general markers. The longest ones push the coordinates to a
													// line of their own, and on the narrowest phones wrap.
													place.areaTitle !== undefined &&
														h.span
															.class(
																cn(
																	tagBaseClassName,
																	"h-auto min-h-5 max-w-full shrink tag-marker-general whitespace-normal",
																),
															)
															.children(place.areaTitle),
													// One press selects both, to paste into a message.
													h.span
														.class(
															"ml-auto cursor-text text-xs text-muted-foreground tabular-nums select-all",
														)
														.attr("title", "Coordinates")
														.children(`${coordinate(place.x)}, ${coordinate(place.y)}`),
												),
										),
								popover
									.close(
										Button(h, {
											variant: "ghost",
											size: "icon-sm",
											class: "absolute top-1 right-1 text-muted-foreground",
										}),
									)
									.attr("aria-label", "Close")
									.children(Icon(h, X)),
							),
					),
				),
			),
	})
