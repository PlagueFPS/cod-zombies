import type { Link } from "@/components/breadcrumbs"
import { Array as Arr, Predicate } from "effect"
import { CustomLink } from "@/components/custom-link"
import { PageShell } from "@/components/page-header"
import { Button } from "@/components/ui/button"
import { omitUndefined } from "@/utils/omit-undefined"
import { capitalize } from "@/utils/shared-functions"

interface INotFoundContent {
	param?: string | undefined
	pathname?: string | undefined
	resource: string
	items?: Link[] | undefined
}

export default function NotFoundContent({ resource, items, pathname, param }: INotFoundContent) {
	const requested =
		Predicate.isNotNullish(param) && Predicate.isTruthy(param)
			? capitalize(param)
			: Predicate.isNotNullish(pathname) && Predicate.isTruthy(pathname)
				? pathname
				: null

	return (
		<PageShell
			links={items ?? []}
			title={`${resource} could not be found`}
			description={
				<>
					{Predicate.isNotNullish(requested) ? (
						<span className="font-medium text-foreground">{requested}</span>
					) : (
						"This page"
					)}{" "}
					doesn&apos;t exist, or it has moved.
				</>
			}
		>
			<NotFoundButtons items={items} />
		</PageShell>
	)
}

const NotFoundButtons = ({ items }: Omit<INotFoundContent, "param" | "resource">) => {
	// Every crumb but the missing page itself.
	const parents =
		Predicate.isNotNullish(items) && Predicate.isTruthy(items) ? items.slice(0, -1) : []

	return (
		<div className="flex flex-wrap items-center gap-3">
			{parents.length > 0 ? (
				Arr.map(parents, item => (
					<Button
						nativeButton={false}
						key={`${item.title}-${item.href}`}
						variant="outline"
						render={
							<CustomLink
								to={item.href}
								{...omitUndefined({ params: item.params, search: item.search })}
							>
								View {item.title}
							</CustomLink>
						}
					/>
				))
			) : (
				<Button
					nativeButton={false}
					variant="outline"
					render={<CustomLink to="/">Back to Home</CustomLink>}
				/>
			)}
		</div>
	)
}
