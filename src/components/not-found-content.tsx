import type { Link } from "@/components/breadcrumbs"
import { Array as Arr, Predicate } from "effect"
import { CustomLink } from "@/components/custom-link"
import { NotFoundBreadcrumbs } from "@/components/not-found-breadcrumbs"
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
	return (
		<div className="container flex h-full flex-col gap-8">
			{items && <NotFoundBreadcrumbs items={items} />}
			<div className="flex h-3/4 grow flex-col items-center justify-center gap-12">
				<div className="flex flex-col items-center justify-center gap-4">
					<h1 className="text-gradient text-2xl font-extrabold tracking-tight sm:text-4xl md:text-5xl lg:text-6xl dark:dark-text-gradient">
						{resource} could not be found
					</h1>
					<p className="text-sm md:text-base lg:text-lg">
						The requested {resource}
						<span className="mx-1 text-primary-gradient font-bold">
							{Predicate.isNotNullish(param) && Predicate.isTruthy(param)
								? capitalize(param)
								: Predicate.isNotNullish(pathname) && Predicate.isTruthy(pathname)
									? pathname
									: null}
						</span>
						does not exist or could not be found
					</p>
				</div>
				<NotFoundButtons items={items} />
			</div>
		</div>
	)
}

const NotFoundButtons = ({ items }: Omit<INotFoundContent, "param" | "resource">) => {
	const newItems =
		Predicate.isNotNullish(items) && Predicate.isTruthy(items) ? items.slice(0, -1) : []

	return (
		<div className="flex w-fit flex-col items-center justify-between gap-8 sm:flex-row">
			{newItems.length > 0 ? (
				Arr.map(newItems, item => (
					<Button
						nativeButton={false}
						key={`${item.title}-${item.href}`}
						variant={"outline"}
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
					variant={"outline"}
					render={<CustomLink to="/">Back to Home</CustomLink>}
				/>
			)}
		</div>
	)
}
