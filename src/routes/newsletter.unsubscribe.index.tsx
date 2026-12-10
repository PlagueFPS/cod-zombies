import { createFileRoute } from "@tanstack/react-router"
import { PageShell } from "@/components/page-header"
import { UnsubscribeForm } from "@/components/unsubscribe-form"

export const Route = createFileRoute("/newsletter/unsubscribe/")({
	head: () => ({
		meta: [{ title: "Newsletter Unsubscribe" }],
	}),
	component: UnsubscribePage,
})

function UnsubscribePage() {
	return (
		<PageShell
			links={[{ title: "Unsubscribe", href: "/newsletter/unsubscribe" }]}
			title="Unsubscribe from Newsletter"
			description="Enter your email address below. We'll send you a confirmation link to complete the unsubscribe process."
		>
			<div className="w-full max-w-md">
				<UnsubscribeForm />
			</div>
		</PageShell>
	)
}
