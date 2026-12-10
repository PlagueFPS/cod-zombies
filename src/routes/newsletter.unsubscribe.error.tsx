import { createFileRoute } from "@tanstack/react-router"
import { CustomLink } from "@/components/custom-link"
import { PageShell } from "@/components/page-header"
import { Button } from "@/components/ui/button"
import { StandardErrorPageSchema } from "@/utils/validation-schemas"

export const Route = createFileRoute("/newsletter/unsubscribe/error")({
	ssr: false,
	validateSearch: StandardErrorPageSchema,
	head: () => ({
		meta: [{ title: "Unsubscribe Failed" }],
	}),
	component: UnsubscribeError,
})

function UnsubscribeError() {
	const { message } = Route.useSearch()

	return (
		<PageShell
			links={[
				{ title: "Unsubscribe", href: "/newsletter/unsubscribe" },
				{ title: "Unsubscribe Failed", href: "/newsletter/unsubscribe/error" },
			]}
			title="Unsubscribe Failed"
			description={message}
		>
			<div className="flex flex-wrap items-center gap-3">
				<Button
					nativeButton={false}
					variant="default"
					render={<CustomLink to="/newsletter/unsubscribe">Try Again</CustomLink>}
				/>
				<Button
					nativeButton={false}
					variant="outline"
					render={<CustomLink to="/">Return to Homepage</CustomLink>}
				/>
			</div>
		</PageShell>
	)
}
