import { createFileRoute } from "@tanstack/react-router"
import { CustomLink } from "@/components/custom-link"
import { PageShell } from "@/components/page-header"
import { Button } from "@/components/ui/button"

export const Route = createFileRoute("/newsletter/subscribe/success")({
	head: () => ({
		meta: [{ title: "Successfully Subscribed" }],
	}),
	component: NewsletterSubscribeSuccess,
})

function NewsletterSubscribeSuccess() {
	return (
		<PageShell
			links={[{ title: "Subscribed", href: "/newsletter/subscribe/success" }]}
			title="Successfully Subscribed"
			description="You're on the list. New guides, important updates and features will land in your inbox."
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
