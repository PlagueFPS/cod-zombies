import type { ErrorComponentProps } from "@tanstack/react-router"
import { useLocation } from "@tanstack/react-router"
import { useEffect } from "react"
import { LazyFeedbackForm } from "@/components/lazy-feedback-form"
import { PageShell } from "@/components/page-header"
import { ErrorButton } from "@/components/ui/error"

export function DefaultError({ error, reset }: ErrorComponentProps) {
	const pathname = useLocation({ select: location => location.pathname })

	useEffect(() => {
		console.error(error)
	}, [error])

	return (
		<PageShell
			links={[]}
			title="Something went wrong"
			description={
				<>
					An error stopped <span className="font-medium text-foreground">{pathname}</span> from
					loading. If it keeps happening, let us know through the feedback form.
				</>
			}
		>
			<div className="flex flex-wrap items-center gap-3">
				<ErrorButton onClick={() => reset()}>Try again</ErrorButton>
				<LazyFeedbackForm />
			</div>
		</PageShell>
	)
}
