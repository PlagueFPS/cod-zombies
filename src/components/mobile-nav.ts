import { Array as Arr, Schema } from "effect"
import { Html } from "effect/ui/html"
import { Drawer, DrawerEvents } from "effect/ui/kit"
import { ChevronRight, Menu } from "lucide"
import { Icon } from "@/components/icon"
import { FeedbackForm } from "@/components/lazy-forms"
import { SiteLogo } from "@/components/site-logo"
import { Socials } from "@/components/socials"
import { ThemeToggle } from "@/components/theme-toggle"
import { Button } from "@/components/ui/button"
import { DonateButton } from "@/components/ui/donate-button"
import { currentSection, NAV_ROUTES } from "@/utils/nav-routes"

export const MobileNav = Html.component({
	name: "MobileNav",
	props: Schema.Struct({ path: Schema.String }),
	model: Schema.Struct({ open: Schema.Boolean }),
	message: DrawerEvents,
	restore: false,
}).make({
	init: () => ({ open: false }),
	update: {
		RequestedOpen: $ => $.evolve({ open: true }),
		RequestedClose: $ => $.evolve({ open: false }),
		Settled: $ => $.model,
		Snapped: $ => $.model,
	},
	view: (h, { open }) =>
		Drawer(h, {
			props: { open, swipeDirection: "right" },
			onEmit: event => event,
			view: drawer =>
				h.div.class("contents").children(
					drawer
						.trigger(Button(h, { variant: "ghost", size: "icon" }))
						.attr("aria-label", "Toggle Nav")
						.children(Icon(h, Menu, "size-6 text-muted-foreground")),
					drawer.portal(h.div.class("dialog-layer"))?.children(
						// Fades with the swipe, so the page shows through as the panel is pulled away.
						drawer.backdrop(
							h.div.class(
								"fixed inset-0 z-50 bg-black/10 opacity-[calc(1-var(--drawer-swipe-progress,0))] transition-opacity duration-300 data-ending-style:opacity-0 data-starting-style:opacity-0 data-swiping:duration-0 supports-backdrop-filter:backdrop-blur-xs",
							),
						),
						drawer.viewport(h.div.class("fixed inset-0 z-50 flex justify-end")).children(
							drawer
								.popup(
									h.div.class(
										Arr.join(
											[
												// No transition while a finger is down, so the panel tracks it 1:1.
												"flex h-full w-3/4 flex-col border-l bg-background text-sm shadow-lg sm:max-w-sm",
												"[transform:translateX(var(--drawer-swipe-movement-x,0px))] transition-transform duration-450 ease-drawer",
												"data-swiping:duration-0 data-swiping:select-none",
												"data-ending-style:[transform:translateX(100%)] data-starting-style:[transform:translateX(100%)]",
												// A fast fling closes faster; the strength scales the remaining slide.
												"data-ending-style:duration-[calc(var(--drawer-swipe-strength,1)*400ms)]",
												// Reduced motion fades instead of sliding. Dragging still follows the finger.
												"motion-reduce:transition-opacity motion-reduce:data-ending-style:[transform:none] motion-reduce:data-ending-style:opacity-0 motion-reduce:data-starting-style:[transform:none] motion-reduce:data-starting-style:opacity-0",
											],
											" ",
										),
									),
								)
								.children(
									drawer.title(h.h2.class("sr-only")).children("Menu"),
									// The same logo as the header, at the header's height, so opening the menu doesn't jump.
									h.div.class("flex h-16 shrink-0 flex-col justify-center border-b px-6").children(
										SiteLogo(
											h,
											h.a
												.class("flex w-fit items-center gap-2")
												.on("click", DrawerEvents.RequestedClose({ reason: "close-press" }), {
													preventDefault: false,
												}),
										),
									),
									// On a short screen, like a phone on its side, the links scroll between the logo and the footer.
									h.nav
										.class("flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain px-6")
										.attr("aria-label", "Main")
										.children(
											...Arr.map(NAV_ROUTES, ({ href, title }) =>
												h.a
													.key(href)
													.class(
														"group flex items-center justify-between border-b py-4 text-lg font-medium text-foreground/80 transition-colors hover:text-foreground data-active:text-primary",
													)
													.attrs({ href, ...currentSection(href, h.props.path) })
													.on("click", DrawerEvents.RequestedClose({ reason: "close-press" }), {
														preventDefault: false,
													})
													.children(
														title,
														Icon(
															h,
															ChevronRight,
															"size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-data-active:text-primary",
														),
													),
											),
										),
									h.div
										.class("flex shrink-0 flex-col gap-4 border-t px-6 py-4")
										.children(
											h.div
												.class("grid grid-cols-2 gap-3")
												.children(
													FeedbackForm(h, { key: "menu", props: { class: "w-full" } }),
													DonateButton(h, { class: "w-full" }),
												),
											h.div
												.class("flex items-center justify-between gap-3")
												.children(
													Socials(h),
													ThemeToggle(h, { props: { hotkey: false, class: "p-0" } }),
												),
										),
								),
						),
					),
				),
		}),
})
