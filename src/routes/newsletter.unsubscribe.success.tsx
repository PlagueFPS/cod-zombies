import { createFileRoute } from "@tanstack/react-router"
import { CustomLink } from "@/components/custom-link"
import { PageShell } from "@/components/page-header"
import { Button } from "@/components/ui/button"

export const Route = createFileRoute("/newsletter/unsubscribe/success")({
	head: () => ({
		meta: [{ title: "Successfully Unsubscribed" }],
	}),
	component: NewsletterUnsubscribeSuccess,
})

function NewsletterUnsubscribeSuccess() {
	return (
		<PageShell
			links={[
				{ title: "Unsubscribe", href: "/newsletter/unsubscribe" },
				{ title: "Unsubscribed", href: "/newsletter/unsubscribe/success" },
			]}
			title="Successfully Unsubscribed"
			description="You won't get any more newsletter emails. We're sorry to see you go!"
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
