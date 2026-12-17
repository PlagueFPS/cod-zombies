import type { Slot } from "@/types/ui"
import type { Html } from "effect/ui/html"
import { cn } from "cn"
import { Breadcrumbs } from "@/components/layout/breadcrumbs"

interface PrivacyPolicyShellOptions<M> {
	/** When the policy changed. */
	readonly updated: Slot<M>
	readonly body: Slot<M>
}

/** The page and title block, which its loading state shares. */
export const PrivacyPolicyShell = <M>(
	h: Html.H<M>,
	{ updated, body }: PrivacyPolicyShellOptions<M>,
) =>
	h.article.class(cn("flex w-full justify-center")).children(
		h.div
			.class(
				cn("mx-auto flex w-full max-w-(--desktop) flex-col items-center justify-start xl:mx-4"),
			)
			.children(
				h.div.class(cn("flex w-full grow flex-col-reverse justify-center xl:flex-row")).children(
					h.section
						.class(cn("flex w-full max-w-7xl flex-col items-center justify-center"))
						.children(
							h.div.class(cn("relative mt-4 w-full xl:my-6")).children(
								h.div
									.class(cn("absolute inset-x-0 -top-10 z-30 mx-auto flex max-w-184 px-4"))
									.children(
										Breadcrumbs(h, {
											links: [{ title: "Privacy Policy", href: "/privacy-policy" }],
										}),
									),
							),
							h.div
								.class(
									cn(
										"mb-4 flex w-full max-w-184 flex-col items-start justify-center border-b-2 px-4 pb-6 md:gap-4",
									),
								)
								.children(
									h.h1
										.class(
											cn(
												"text-gradient pb-2 text-4xl font-extrabold md:text-5xl lg:text-6xl dark:dark-text-gradient",
											),
										)
										.children("Privacy Policy"),
									updated,
								),
							body,
						),
				),
			),
	)
