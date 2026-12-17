import type { Html } from "effect/ui/html"
import { cn } from "cn"
import { Array as Arr } from "effect"
import { MobileNav } from "@/components/layout/mobile-nav"
import { currentSection, NAV_ROUTES } from "@/components/layout/nav-routes"
import { SiteLogo } from "@/components/layout/site-logo"
import { ThemeToggle } from "@/components/layout/theme-toggle"
import { Separator } from "@/components/ui/separator"
import { FeedbackForm } from "@/forms/lazy-forms"
import { SearchDialog } from "@/search/search-dialog"

export const Header = <M>(h: Html.H<M>, { path }: { readonly path: string }) =>
	h.header
		.class(cn("sticky top-0 z-50 w-full border-b bg-background/90 backdrop-blur-xs"))
		.children(
			h.div.class(cn("container flex h-16 w-full items-center bg-transparent px-4")).children(
				SiteLogo(
					h,
					h.a
						.class(cn("mr-auto flex items-center justify-center gap-2"))
						.attr("data-press-nav", ""),
				),
				h.nav
					.class(
						cn(
							"mx-auto hidden h-full w-fit items-center justify-center gap-8 text-foreground/80 lg:flex",
						),
					)
					.children(
						...Arr.map(NAV_ROUTES, ({ href, title }) =>
							h.a
								.key(href)
								.class(
									cn(
										"flex items-center justify-center gap-2 text-foreground/80 transition-colors hover:text-foreground data-active:text-primary",
									),
								)
								.attrs({
									href,
									"aria-label": `Go to ${title} page`,
									"data-press-nav": "",
									...currentSection(href, path),
								})
								.children(h.span.class(cn("font-medium")).children(title)),
						),
					),
				h.div
					.class(cn("flex h-full w-fit items-center justify-center gap-2 self-end"))
					.children(
						SearchDialog(h, {}),
						FeedbackForm(h, { key: "header", props: { class: cn("hidden lg:flex") } }),
						h.div
							.class(cn("hidden items-center gap-2 lg:inline-flex"))
							.children(
								Separator(h, { orientation: "vertical", class: cn("min-h-6") }),
								ThemeToggle(h, { props: { hotkey: true, class: cn("mr-1 xl:mr-0") } }),
							),
					),
				h.div
					.class(cn("inline-flex items-center gap-2 lg:hidden"))
					.children(Separator(h, { orientation: "vertical" }), MobileNav(h, { props: { path } })),
			),
		)
