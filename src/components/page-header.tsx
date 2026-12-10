import { Predicate } from "effect"
import { Breadcrumbs, type Link } from "@/components/breadcrumbs"

interface PageShellProps {
	/** The trail after Home. Leave it empty for a page with no place in the site, like an unknown URL. */
	links: Link[]
	title: React.ReactNode
	description?: React.ReactNode
	children?: React.ReactNode
}

/**
 * The listing pages' header (breadcrumbs, gradient title, muted description) for pages that aren't
 * listings: not found, errors and the newsletter pages. Same container, sizes and alignment, so every
 * page starts the same way.
 */
export function PageShell({ links, title, description, children }: PageShellProps) {
	return (
		<div className="flex w-full flex-col items-center">
			<div className="container flex w-full flex-col gap-6 pb-16">
				<Breadcrumbs links={links} />
				<header className="flex flex-col gap-2">
					<h1 className="text-gradient text-3xl font-extrabold tracking-tight lg:text-6xl dark:dark-text-gradient">
						{title}
					</h1>
					{Predicate.isNotNullish(description) ? (
						<p className="max-w-2xl text-muted-foreground sm:text-lg">{description}</p>
					) : null}
				</header>
				{children}
			</div>
		</div>
	)
}
