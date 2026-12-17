import type { Html } from "effect/ui/html"
import { cn } from "cn"
import { Array as Arr } from "effect"
import { Breadcrumbs, type Crumb } from "@/components/layout/breadcrumbs"
import { buttonClass } from "@/components/ui/button"

interface NotFoundOptions {
	/** What was asked for, such as `Relic`. */
	readonly resource: string
	/** Its name in the address. */
	readonly name: string
	/** The way to it. The listings on the way are offered instead. */
	readonly trail?: ReadonlyArray<Crumb>
}

export const NotFound = <M>(h: Html.H<M>, { resource, name, trail = [] }: NotFoundOptions) => {
	const listings = trail.slice(0, -1)

	const links: ReadonlyArray<{ readonly href: string; readonly label: string }> =
		listings.length > 0
			? Arr.map(listings, ({ href, title }) => ({ href, label: `View ${title}` }))
			: [{ href: "/", label: "Back to Home" }]

	return h.div.class(cn("container flex h-full flex-col gap-8")).children(
		trail.length > 0 && Breadcrumbs(h, { links: trail, class: cn("ml-4") }),
		h.div.class(cn("flex h-3/4 grow flex-col items-center justify-center gap-12")).children(
			h.div
				.class(cn("flex flex-col items-center justify-center gap-4"))
				.children(
					h.h1
						.class(
							cn(
								"text-gradient text-2xl font-extrabold tracking-tight sm:text-4xl md:text-5xl lg:text-6xl dark:dark-text-gradient",
							),
						)
						.children(`${resource} could not be found`),
					h.p
						.class(cn("text-sm md:text-base lg:text-lg"))
						.children(
							`The requested ${resource}`,
							h.span.class(cn("mx-1 text-primary-gradient font-bold")).children(name),
							"does not exist or could not be found",
						),
				),
			h.div
				.class(cn("flex w-fit flex-col items-center justify-between gap-8 sm:flex-row"))
				.children(
					...Arr.map(links, ({ href, label }) =>
						h.a
							.key(`${label} ${href}`)
							.class(buttonClass({ variant: "outline" }))
							.attr("href", href)
							.children(label),
					),
				),
		),
	)
}
