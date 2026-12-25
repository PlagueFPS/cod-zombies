import type { Html } from "effect/ui/html"
import { cn } from "cn"
import { Array as Arr } from "effect"
import { Copyright } from "@/components/layout/copyright"
import { DonateButton } from "@/components/layout/donate-button"
import { NAV_ROUTES } from "@/components/layout/nav-routes"
import { SiteLogo } from "@/components/layout/site-logo"
import { Socials } from "@/components/socials"
import { ContactForm, SubscribeForm } from "@/forms/lazy-forms"
import { AppRoute } from "@/routes"

const smallLink = cn(
	"text-xs text-muted-foreground underline hover:text-foreground hover:no-underline",
)

const Newsletter = <M>(h: Html.H<M>) =>
	h.div
		.class(cn("flex w-full max-w-md flex-col items-start"))
		.children(
			h.div.class(cn("text-base font-medium")).children("Subscribe to our newsletter"),
			h.p
				.class(cn("mb-2 text-sm text-muted-foreground"))
				.children("Stay updated on new releases, important updates, and features."),
			SubscribeForm(h, {}),
			h.a
				.class(cn("mt-2 underline-offset-4", smallLink))
				.attrs({ href: AppRoute.Unsubscribe.href(), "data-press-nav": "" })
				.children("Unsubscribe"),
		)

export const Footer = <M>(h: Html.H<M>) =>
	h.footer.class(cn("relative container m-auto border-t px-4 py-10 text-sm")).children(
		h.div
			.class(cn("grid gap-10 md:grid-cols-[minmax(0,1fr)_minmax(0,0.7fr)_minmax(0,1.3fr)]"))
			.children(
				h.div
					.class(cn("flex flex-col items-start gap-4"))
					.children(
						SiteLogo(h, h.a.class(cn("flex items-center gap-2")).attr("data-press-nav", "")),
						h.p
							.class(cn("max-w-xs text-muted-foreground"))
							.children("Guides to the quests, relics, enemies and maps of Call of Duty: Zombies."),
						Socials(h),
					),
				h.nav
					.class(cn("flex flex-col gap-3"))
					.attr("aria-labelledby", "footer-guides")
					.children(
						h.p
							.id("footer-guides")
							.class(cn("text-[13px] font-medium text-muted-foreground"))
							.children("Guides"),
						h.ul
							.class(cn("grid grid-cols-2 gap-x-6 gap-y-2 md:grid-cols-1"))
							.children(
								...Arr.map(NAV_ROUTES, ({ href, title }) =>
									h.li
										.key(href)
										.children(
											h.a
												.class(cn("text-foreground/80 transition-colors hover:text-foreground"))
												.attrs({ href, "data-press-nav": "" })
												.children(title),
										),
								),
							),
					),
				// Phones lead with the newsletter, the footer's one action; wider screens read it last.
				h.div.class(cn("order-first md:order-none")).children(Newsletter(h)),
			),
		h.div
			.class(
				cn("mt-10 flex flex-col gap-6 border-t pt-6 md:flex-row md:items-start md:justify-between"),
			)
			.children(
				h.div.class(cn("flex flex-col gap-3")).children(
					Copyright(h, { class: cn("border-none py-0 md:pr-0") }),
					h.a
						.class(cn(`w-fit underline-offset-2 ${smallLink}`))
						.attrs({ href: AppRoute.PrivacyPolicy.href(), "data-press-nav": "" })
						.children("Privacy Policy"),
				),
				h.div
					.class(cn("flex shrink-0 items-center gap-3"))
					.children(ContactForm(h, { key: "footer", props: {} }), DonateButton(h)),
			),
	)
