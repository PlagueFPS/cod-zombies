import type { Guide, TipKey } from "@/guides/guide"
import type { Drawn } from "@/types/ui"
import type { Scope } from "effect"
import { cn } from "cn"
import { Array as Arr, Effect, Schema, String as Str } from "effect"
import { Command, UiSchema, View } from "effect/ui"
import { Html } from "effect/ui/html"
import { Popover, PopoverTrigger } from "effect/ui/kit"
import { IconImage } from "@/components/icons/icon-image"
import { TipCard, tipTrigger } from "@/guides/tip-card"

/**
 * How deep tips open inside each other: a zombie's weakness opens its ammo mod, whose augments
 * open in turn. An augment opens nothing.
 */
const DEPTHS = [0, 1, 2] as const

type Depth = (typeof DEPTHS)[number]

const OPEN_DELAY = 200

/** For this long after the last tip closes, the next opens at once, so scanning a row of them doesn't wait on each. */
const CoolDown = Command.make("CoolDown", { mode: "switch" }, () => Effect.sleep("400 millis"))

const Message = UiSchema.TaggedEnum({
	RequestedOpen: { depth: Schema.Literals(DEPTHS), triggerId: Schema.NullOr(Schema.String) },
	RequestedClose: { depth: Schema.Literals(DEPTHS) },
	CooledDown: {},
})

const popupId = (depth: number) => `tip-${depth}`

/**
 * One popover per depth serves every item, so a guide with a hundred items draws three popovers.
 * `open` holds the ids of the open triggers, outermost first.
 */
const OpenTips = Html.component({
	name: "OpenTips",
	model: Schema.Struct({ open: Schema.Array(Schema.String), isWarm: Schema.Boolean }),
	message: Message,
	restore: false,
}).make({
	init: () => ({ open: [], isWarm: false }),
	update: {
		// Opening a tip closes the ones inside the tip it replaces.
		RequestedOpen: ($, { depth, triggerId }) =>
			triggerId === null
				? $.model
				: $.evolve({ open: [...Arr.take($.model.open, depth), triggerId] }),
		RequestedClose: ($, { depth }) =>
			depth === 0
				? $.evolve({ open: [], isWarm: true }).run(
						CoolDown.make().pipe(Command.map(() => Message.CooledDown())),
					)
				: $.evolve({ open: Arr.take($.model.open, depth) }),
		CooledDown: $ => $.evolve({ isWarm: false }),
	},
	parts: (p, { open, isWarm }) => {
		const layer = (depth: Depth) => ({
			key: popupId(depth),
			props: {
				open: depth < open.length,
				id: popupId(depth),
				triggerId: open[depth] ?? null,
				side: "top" as const,
				sideOffset: 4,
				// Clear of the 64px sticky header and the screen edges; the popup flips or shifts to fit.
				collisionPadding: { top: 72, right: 8, bottom: 8, left: 8 },
			},
			onEmit: {
				RequestedOpen: ({ triggerId }: { readonly triggerId: string | null }) =>
					Message.RequestedOpen({ depth, triggerId }),
				RequestedClose: () => Message.RequestedClose({ depth }),
				Settled: () => undefined,
			},
		})

		return p.child(Popover, {
			...layer(0),
			parts: outer =>
				p.child(Popover, {
					...layer(1),
					parts: middle =>
						p.child(Popover, {
							...layer(2),
							parts: inner => ({
								layers: [outer, middle, inner] as const,
								open,
								delay: isWarm ? 0 : OPEN_DELAY,
							}),
						}),
				}),
		})
	},
})

/** A trigger's id starts with the key of its tip, so the popover it opens knows what to draw. */
const keyOf = (triggerId: string): TipKey => Arr.headNonEmpty(Str.split(triggerId, "#"))

type TipTrigger<M> = Html.Element<
	M,
	Scope.Scope,
	Html.EventsOf<"button">,
	HTMLButtonElement,
	"button"
>

export interface TipViews<M> {
	/** An item's name in a sentence, which opens its tip. `place` tells apart the names of one item. */
	readonly Tip: (key: TipKey, place: string) => TipTrigger<M>
	/** The popovers. Draw them once, outside any paragraph. */
	readonly layers: Drawn<M>
}

/** Draws a page whose items open tips from `table`. */
export const WithTips = <M>(
	h: Html.H<M>,
	table: Guide["tips"],
	view: (tips: TipViews<M>) => Drawn<M>,
) =>
	OpenTips(h, {
		view: ({ layers, open, delay }) => {
			const trigger = (key: TipKey, depth: Depth, place: string) => {
				const tip = table[key]

				// Every key comes from the build, which fails on one that has no tip.
				if (tip === undefined) return h.button.children(key)

				const { icon, isPadded, class: tone } = tipTrigger(tip)
				const id = `${key}#${place}`

				return PopoverTrigger(h, {
					element: h.button
						.id(id)
						// Every kind of item reads the same in a sentence: one icon size, one gap, a dotted
						// underline in the item's own color that turns solid on hover. Its icon isn't a guide image.
						.class(
							cn(
								"not-typeset group relative inline-flex cursor-default items-baseline gap-1 align-baseline focus-visible:rounded-xs focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
							),
						),
					props: { open: open[depth] === id, popupId: popupId(depth), openOnHover: true, delay },
				}).children(
					icon !== null &&
						IconImage(h, {
							image: icon,
							alt: "",
							width: 24,
							height: 24,
							sizes: "48px",
							class: cn(
								"shrink-0 self-center object-contain",
								// Padded art is drawn larger and pulled in by negative margins: it looks the size of
								// the other icons and takes the same space.
								isPadded ? "-m-[0.2em] size-[1.75em]" : "size-[1.35em]",
							),
						}),
					h.span
						.class(
							cn(
								"underline decoration-dotted decoration-[1.5px] underline-offset-4 group-hover:decoration-solid",
								tone,
							),
						)
						.children(tip.title),
				)
			}

			const drawLayer = (depth: Depth, inner?: Drawn<M>): Drawn<M> => {
				const popover = layers[depth]
				const tip = popover.triggerId === null ? undefined : table[keyOf(popover.triggerId)]

				return (
					popover.portal(h.div.class(cn("dialog-layer")))?.children(
						popover.positioner(h.div.class(cn("isolate z-50 popup-layer"))).children(
							popover
								.popup(h.div)
								.class(
									// With nothing focusable inside, Enter focuses the card itself, so it needs its own focus outline.
									cn(
										"z-50 flex max-h-(--available-height) w-80 max-w-(--available-width) origin-(--transform-origin) flex-col overflow-y-auto rounded-xl bg-popover text-sm text-popover-foreground shadow-lg ring-1 ring-foreground/10 duration-100 ease-out focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary focus-visible:outline-solid data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95 data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 data-[side=bottom]:slide-in-from-top-2 data-[side=top]:slide-in-from-bottom-2",
									),
								)
								.attr("aria-label", tip?.title)
								.children(
									tip !== undefined &&
										TipCard(h, tip, key =>
											// The innermost tips name nothing, so the depth never runs out.
											depth === 2
												? View.text("")
												: trigger(key, depth === 0 ? 1 : 2, `in-${depth}`),
										),
									inner,
								),
						),
					) ?? View.text("")
				)
			}

			return view({
				Tip: (key, place) => trigger(key, 0, place),
				layers: drawLayer(0, drawLayer(1, drawLayer(2))),
			})
		},
	})
