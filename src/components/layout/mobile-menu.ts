import { cn } from "cn"
import { Array as Arr, Schema } from "effect"
import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import { Drawer, DrawerEvents } from "effect/ui/kit"
import { ChevronRight } from "lucide"
import { Icon } from "@/components/icons/icon"
import { DonateButton } from "@/components/layout/donate-button"
import { currentSection, NAV_ROUTES } from "@/components/layout/nav-routes"
import { SiteLogo } from "@/components/layout/site-logo"
import { ThemeToggle } from "@/components/layout/theme-toggle"
import { Socials } from "@/components/socials"
import { FeedbackForm } from "@/forms/lazy-forms"

export const MobileMenuEvents = UiSchema.TaggedEnum({ RequestedClose: {} })

export const MobileMenu = Html.component({
	name: "MobileMenu",
	props: Schema.Struct({ open: Schema.Boolean, id: Schema.String, path: Schema.String }),
	model: Schema.Struct({}),
	message: DrawerEvents,
	events: MobileMenuEvents,
	restore: false,
}).make({
	init: () => ({}),
	update: {
		RequestedOpen: $ => $.model,
		RequestedClose: $ => $.emit(MobileMenuEvents.RequestedClose()),
		Settled: $ => $.model,
		Snapped: $ => $.model,
	},
	view: h =>
		Drawer(h, {
			props: { open: h.props.open, id: h.props.id, swipeDirection: "right" },
			onEmit: event => event,
			view: drawer =>
				h.div.class(cn("contents")).children(
					drawer.portal(h.div.class(cn("dialog-layer")))?.children(
						drawer.backdrop(
							h.div.class(
								cn(
									"fixed inset-0 z-50 bg-black/10 opacity-[calc(1-var(--drawer-swipe-progress,0))] transition-opacity duration-300 data-ending-style:opacity-0 data-starting-style:opacity-0 data-swiping:duration-0 supports-backdrop-filter:backdrop-blur-xs",
								),
							),
						),
						drawer.viewport(h.div.class(cn("fixed inset-0 z-50 flex justify-end"))).children(
							drawer
								.popup(
									h.div.class(
										Arr.join(
											[
												"flex h-full w-3/4 flex-col border-l bg-background text-sm shadow-lg sm:max-w-sm",
												"[transform:translateX(var(--drawer-swipe-movement-x,0px))] transition-transform duration-450 ease-drawer",
												"data-swiping:duration-0 data-swiping:select-none",
												"data-ending-style:[transform:translateX(100%)] data-starting-style:[transform:translateX(100%)]",
												"data-ending-style:duration-[calc(var(--drawer-swipe-strength,1)*400ms)]",
												"motion-reduce:transition-opacity motion-reduce:data-ending-style:[transform:none] motion-reduce:data-ending-style:opacity-0 motion-reduce:data-starting-style:[transform:none] motion-reduce:data-starting-style:opacity-0",
											],
											" ",
										),
									),
								)
								.children(
									drawer.title(h.h2.class(cn("sr-only"))).children("Menu"),
									h.div
										.class(cn("flex h-16 shrink-0 flex-col justify-center border-b px-6"))
										.children(
											SiteLogo(
												h,
												h.a
													.class(cn("flex w-fit items-center gap-2"))
													.on("click", DrawerEvents.RequestedClose({ reason: "close-press" }), {
														preventDefault: false,
													}),
											),
										),
									h.nav
										.class(
											cn("flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain px-6"),
										)
										.attr("aria-label", "Main")
										.children(
											...Arr.map(NAV_ROUTES, ({ href, title }) =>
												h.a
													.key(href)
													.class(
														cn(
															"group flex items-center justify-between border-b py-4 text-lg font-medium text-foreground/80 transition-colors hover:text-foreground data-active:text-primary",
														),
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
															cn(
																"size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-data-active:text-primary",
															),
														),
													),
											),
										),
									h.div
										.class(cn("flex shrink-0 flex-col gap-4 border-t px-6 py-4"))
										.children(
											h.div
												.class(cn("grid grid-cols-2 gap-3"))
												.children(
													FeedbackForm(h, { key: "menu", props: { class: cn("w-full") } }),
													DonateButton(h, { class: cn("w-full") }),
												),
											h.div
												.class(cn("flex items-center justify-between gap-3"))
												.children(
													Socials(h),
													ThemeToggle(h, { props: { hotkey: false, class: cn("p-0") } }),
												),
										),
								),
						),
					),
				),
		}),
})
