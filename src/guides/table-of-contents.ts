import { BrowserStream } from "@effect/platform-browser"
import { cn } from "cn"
import { Array as Arr, Effect, Option, Schema, Stream } from "effect"
import { Command, Mount, Subscription, UiSchema } from "effect/ui"
import { Html, HtmlCommand, type HtmlKeyboard, HtmlSubscription } from "effect/ui/html"
import { Collapsible } from "effect/ui/kit"
import { ChevronDown, ChevronUp } from "lucide"
import { Icon } from "@/components/icons/icon"
import { TooltipShortcut } from "@/components/tooltip-shortcut"
import { Button } from "@/components/ui/button"
import { Progress } from "@/components/ui/progress"
import { Tooltip } from "@/components/ui/tooltip"
import { scrollListToItem } from "@/utils/scroll-list-to-item"

const GuideHeading = Schema.Struct({
	level: Schema.Literals([2, 3, 4]),
	text: Schema.String,
	id: Schema.String,
})

type GuideHeading = typeof GuideHeading.Type

const Position = Schema.Struct({
	/** The heading the reader is under, or `null` above the first. */
	current: Schema.NullOr(Schema.String),
	/** How far into the guide they are, in percent. */
	progress: Schema.Finite,
})

const Message = UiSchema.TaggedEnum({
	Scrolled: { position: Position },
	ToggledList: {},
	ToggledPanel: { isOpen: Schema.Boolean },
	PressedTop: {},
	FollowedLink: {},
})

const readPosition = (headings: ReadonlyArray<GuideHeading>): typeof Position.Type => {
	// The current heading is the last one above this line. Every one is measured again, so
	// scrolling up and jumps that skip sections can't leave a stale one behind.
	const line = window.innerHeight * 0.25

	const current = Arr.findLast(headings, ({ id }) => {
		const heading = document.getElementById(id)

		return heading !== null && heading.getBoundingClientRect().top <= line
	})

	const distance = (document.getElementById("body")?.scrollHeight ?? 0) - window.innerHeight

	return {
		current: Option.getOrNull(Option.map(current, ({ id }) => id)),
		progress:
			distance > 0 ? Math.min(Math.max(Math.round((window.scrollY / distance) * 100), 0), 100) : 0,
	}
}

const nextFrame = Effect.callback<void>(resume => {
	const frame = requestAnimationFrame(() => resume(Effect.void))

	return Effect.sync(() => cancelAnimationFrame(frame))
})

const oncePerFrame = <A>(read: () => A) =>
	Stream.mapArrayEffect(() => Effect.map(nextFrame, () => Arr.of(read())))

/** Where the reader is in the guide, read at most once a frame while they scroll. */
const readingPosition = (headings: ReadonlyArray<GuideHeading>) =>
	Subscription.make(
		"readingPosition",
		Stream.suspend(() =>
			Stream.merge(
				BrowserStream.fromEventListenerWindow("scroll", { passive: true }),
				BrowserStream.fromEventListenerWindow("resize"),
			),
		).pipe(
			oncePerFrame(() => readPosition(headings)),
			Stream.merge(Stream.sync(() => readPosition(headings))),
			Stream.changesWith((a, b) => a.current === b.current && a.progress === b.progress),
			Stream.map(position => Message.Scrolled({ position })),
		),
	)

const LIST = "guide-contents"

const PANEL = "guide-contents-panel"

/** Keeps the current entry of the list in view once the list has been drawn. */
const ShowCurrent = Command.make(
	"ShowCurrent",
	{ args: { where: Schema.Literals(["list", "panel"]) } },
	({ where }) =>
		HtmlCommand.WaitForPaint.make({}).effect.pipe(
			Effect.andThen(
				Effect.sync(() => {
					const list = document.getElementById(where === "list" ? LIST : PANEL)
					const current = list?.querySelector<HTMLElement>("[aria-current]")

					if (list === null || current == null) return

					// The panel opens on the current section, deep in a long guide.
					if (where === "panel") return scrollListToItem(current, list.parentElement)

					// Not under the pointer, so it never fights someone scrolling it.
					if (!list.matches(":hover"))
						scrollListToItem(current, list, { onlyIfHidden: true, smooth: true })
				}),
			),
		),
)

const SCROLL_MS = 200

const ScrollToTop = Command.make("ScrollToTop", {}, () =>
	Effect.callback<void>(resume => {
		const from = window.scrollY
		const start = performance.now()

		const step = (now: number) => {
			const progress = Math.min((now - start) / SCROLL_MS, 1)

			window.scrollTo(0, from * 0.5 * (1 + Math.cos(Math.PI * progress)))

			if (progress < 1) requestAnimationFrame(step)
			else resume(Effect.void)
		}

		requestAnimationFrame(step)
	}),
)

/** Holds the page still behind the open panel. */
export const HoldPage = Mount.make("HoldPage", {}, (_: HTMLElement) =>
	Effect.acquireRelease(
		Effect.sync(() => {
			const html = document.documentElement
			const saved = { overflow: html.style.overflow, paddingRight: html.style.paddingRight }
			const gap = Math.max(0, window.innerWidth - html.clientWidth)
			html.style.overflow = "hidden"

			if (gap > 0) html.style.paddingRight = `${gap}px`

			return saved
		}),
		({ overflow, paddingRight }) =>
			Effect.sync(() => {
				const html = document.documentElement
				html.style.overflow = overflow
				html.style.paddingRight = paddingRight
			}),
	).pipe(Effect.andThen(Effect.never)),
)

/** A Mac types another letter while Alt is held, so each shortcut has that one too. */
const altKey = <M>(
	key: string,
	onMac: string,
	message: M,
): readonly [HtmlKeyboard.Shortcut<M>, HtmlKeyboard.Shortcut<M>] => [
	{ key, alt: true, message },
	{ key: onMac, alt: true, message },
]

/** A column on wide screens, a bar with a panel on narrow ones. Both are in the page and CSS picks one, so nothing moves on hydration. */
export const TableOfContents = Html.component({
	name: "TableOfContents",
	props: Schema.Struct({
		headings: Schema.Array(GuideHeading),
		class: Schema.optionalKey(Schema.String),
	}),
	model: Schema.Struct({
		...Position.fields,
		isExpanded: Schema.Boolean,
		isPanelOpen: Schema.Boolean,
	}),
	message: Message,
	restore: false,
}).make({
	init: () => ({ current: null, progress: 0, isExpanded: true, isPanelOpen: false }),
	update: {
		Scrolled: ($, { position }) =>
			position.current === $.model.current || !$.model.isExpanded
				? $.evolve(position)
				: $.evolve(position).run(ShowCurrent.make({ where: "list" }).pipe(Command.asNoop)),
		ToggledList: $ =>
			$.evolve({ isExpanded: !$.model.isExpanded }).run(
				ShowCurrent.make({ where: "list" }).pipe(Command.asNoop),
			),
		ToggledPanel: ($, { isOpen }) =>
			isOpen
				? $.evolve({ isPanelOpen: true }).run(
						ShowCurrent.make({ where: "panel" }).pipe(Command.asNoop),
					)
				: $.evolve({ isPanelOpen: false }),
		PressedTop: $ => $.run(ScrollToTop.make().pipe(Command.asNoop)),
		FollowedLink: $ => $.evolve({ isPanelOpen: false }),
	},
	subscriptions: ({ props: { headings } }) => [
		readingPosition(headings),
		HtmlSubscription.shortcuts([
			...altKey("c", "ç", Message.ToggledList()),
			...altKey("t", "†", Message.PressedTop()),
		]),
	],
	view: (h, { current, progress, isExpanded, isPanelOpen }) => {
		const { headings } = h.props

		const currentTitle = Option.match(
			Arr.findFirst(headings, ({ id }) => id === current),
			{ onNone: () => "Introduction", onSome: ({ text }) => text },
		)

		const entries = (rowClass: string, link: () => typeof h.a | ReturnType<typeof h.a.class>) =>
			Arr.map(headings, ({ id, level, text }) => {
				const isCurrent = id === current
				const isSub = level !== 2

				return (
					h.li
						.key(id)
						// Sub-entries hang off a line on the left, so it's clear which step they belong to.
						.class(cn({ "ml-1.5 border-l": isSub, "border-primary": isSub && isCurrent }))
						.children(
							link()
								.attrs({ href: `#${id}`, "aria-current": isCurrent ? "location" : undefined })
								.class(
									cn(
										rowClass,
										"font-medium text-foreground/90 transition-colors hover:text-primary",
										{
											"pl-4 text-foreground/70": level === 3,
											"pl-8 font-normal text-foreground/60": level === 4,
											"text-primary": isCurrent,
										},
									),
								)
								.children(text),
						)
				)
			})

		const column = h.aside
			.class(
				cn(
					"sticky top-20 z-40 ml-4 hidden h-fit w-85 shrink-0 bg-transparent px-6 xl:block",
					h.props.class,
				),
			)
			.children(
				h.div.class("relative flex flex-col").children(
					h.div
						.class("mt-4 flex flex-col gap-2")
						.children(
							h.div
								.class("flex items-center justify-between text-xs")
								.children(
									h.span.class("text-muted-foreground").children("Guide progress"),
									h.span.class("font-medium tabular-nums").children(`${progress}%`),
								),
							Progress(h, { value: progress, label: "Guide progress" }),
						),
					h.div.class("-mx-2.5 mt-4 border-t pt-2").children(
						Tooltip(h, {
							key: "toggle",
							trigger: Button(h, {
								variant: "ghost",
								size: "sm",
								// The ghost variant also fills when expanded, which a header row shouldn't.
								class:
									"h-auto min-h-8 w-full justify-between py-1.5 aria-expanded:not-hover:bg-transparent hover:dark:bg-input/30",
							})
								.attrs({ "aria-expanded": isExpanded ? "true" : "false", "aria-controls": LIST })
								.on("click", Message.ToggledList())
								.children(
									h.span.class("flex min-w-0 flex-col items-start gap-0.5").children(
										h.span.class("text-sm font-medium").children("On this page"),
										// Collapsed, the list can't show where you are, so the header does.
										!isExpanded &&
											h.span
												.class("max-w-full truncate text-xs text-primary")
												.children(currentTitle),
									),
									Icon(h, isExpanded ? ChevronUp : ChevronDown, "size-4"),
								),
							content: TooltipShortcut(h, {
								label: isExpanded ? "Collapse" : "Expand",
								keys: "Alt+C",
							}),
						}),
					),
					h.div
						.id(LIST)
						// Collapsed to no height, so `inert` keeps its links out of the tab order.
						.attr("inert", isExpanded ? undefined : "")
						.class(
							cn(
								"grid min-h-0 transition-[grid-template-rows] duration-200 ease-out motion-reduce:transition-none",
								isExpanded ? "grid-rows-[1fr]" : "grid-rows-[0fr]",
							),
						)
						.children(
							h.nav
								.attr("aria-label", "Table of contents")
								// As tall as the screen allows below the sticky header, progress and toggle, leaving room for Scroll to Top.
								.class(
									"size-full max-h-[calc(100svh-17rem)] min-h-0 scroll-fade-y overflow-y-auto overscroll-contain",
								)
								.children(
									h.ul
										.class("flex flex-col py-4 text-sm")
										.children(...entries("block py-1.5", () => h.a)),
								),
						),
					h.div
						.class(
							cn(
								"sticky bottom-0 flex w-full items-center justify-center py-4",
								isExpanded && "mt-4 border-t",
							),
						)
						.children(
							Tooltip(h, {
								key: "top",
								side: "bottom",
								trigger: Button(h, { variant: "outline" })
									.on("click", Message.PressedTop())
									.children("Scroll to Top"),
								content: TooltipShortcut(h, { keys: "Alt+T" }),
							}),
						),
				),
			)

		const bar = Collapsible(h, {
			props: { open: isPanelOpen },
			onEmit: {
				Toggled: ({ open }) => Message.ToggledPanel({ isOpen: open }),
				Settled: () => undefined,
			},
			view: collapsible =>
				h.div
					.class("sticky top-16 z-50 w-full bg-background/90 backdrop-blur-xs xl:hidden")
					.children(
						collapsible.trigger(h.button.class("w-full")).children(
							h.div.class("relative flex w-full flex-col items-center p-3").children(
								h.div
									.class("flex w-full items-center gap-1 overflow-hidden")
									.children(
										h.span.class("truncate font-bold").children(currentTitle),
										Icon(
											h,
											ChevronDown,
											cn(
												"ml-auto size-5 shrink-0 transition-transform duration-200 ease-out motion-reduce:transition-none",
												isPanelOpen && "rotate-180",
											),
										),
									),
								Progress(h, {
									value: progress,
									label: "Guide progress",
									class: "absolute right-0 bottom-0 z-50",
								}),
							),
						),
						collapsible
							.panel(h.div.class("flex min-h-svh flex-col gap-4"))
							?.onMount(HoldPage())
							.children(
								h.div
									.id(PANEL)
									.class(
										"max-h-[90dvh] overflow-y-auto overscroll-contain border-t bg-background px-4 py-4",
									)
									.children(
										h.nav
											.class("pb-12")
											.attr("aria-label", "Table of contents")
											.children(
												h.ul.class("flex flex-col text-sm").children(
													// 44px rows: a comfortable thumb target in a list this long.
													...entries("flex min-h-11 items-center py-2", () =>
														h.a.on("click", Message.FollowedLink()),
													),
												),
											),
									),
							),
					),
		})

		return h.div.class("contents").children(column, bar)
	},
})
