import { createFileRoute } from "@tanstack/react-router"
import { CustomLink } from "@/components/custom-link"
import { PageShell } from "@/components/page-header"
import { Button } from "@/components/ui/button"
import { StandardErrorPageSchema } from "@/utils/validation-schemas"

export const Route = createFileRoute("/newsletter/subscribe/error")({
	ssr: false,
	validateSearch: StandardErrorPageSchema,
	head: () => ({
		meta: [{ title: "Subscription Failed" }],
	}),
	component: SubscribeError,
})

function SubscribeError() {
	const { message } = Route.useSearch()

	return (
		<PageShell
			links={[{ title: "Subscribe Failed", href: "/newsletter/subscribe/error" }]}
			title="Subscribe Failed"
			description={message}
		>
			<div className="flex flex-wrap items-center gap-3">
				<Button
					nativeButton={false}
					variant="outline"
					render={<CustomLink to="/">Return to Homepage</CustomLink>}
				/>
			</div>
		</PageShell>
	)
}
