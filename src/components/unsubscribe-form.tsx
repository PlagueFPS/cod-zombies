import { useForm } from "@tanstack/react-form"
import { useServerFn } from "@tanstack/react-start"
import { Send } from "lucide-react"
import { useTransition } from "react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Spinner } from "@/components/ui/spinner"
import { unsubscribeFromNewsletter } from "@/data/server-functions/email"
import { StandardNewsletterFormSchema } from "@/utils/validation-schemas"

export function UnsubscribeForm() {
	const [isPending, startTransition] = useTransition()
	const unsubscribe = useServerFn(unsubscribeFromNewsletter)

	const form = useForm({
		defaultValues: {
			email: "",
		},
		validators: {
			onBlur: StandardNewsletterFormSchema,
		},
		onSubmit: ({ value }) => {
			startTransition(async () => {
				const result = await unsubscribe({ data: value })

				if (result.success) {
					toast.success("We've received your request", {
						description: result.message,
						duration: 5000,
						position: "bottom-right",
					})
					form.reset()
				} else {
					toast.error("Failed to send confirmation email!", {
						description: result.message,
						duration: 5000,
						position: "bottom-right",
					})
					form.reset()
				}
			})
		},
	})

	const handleSubmit = (e: React.SubmitEvent<HTMLFormElement>) => {
		e.preventDefault()
		void form.handleSubmit()
	}

	const handleKeyDown = (e: React.KeyboardEvent) => {
		if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
			e.preventDefault()
			void form.handleSubmit()
		}
	}

	return (
		<form id="unsubscribe-form" onSubmit={handleSubmit} className="w-full space-y-4">
			<div className="space-y-2">
				<FieldGroup>
					<form.Field name="email">
						{field => {
							const isInvalid = field.state.meta.isTouched && !field.state.meta.isValid

							return (
								<Field data-invalid={isInvalid}>
									<FieldLabel htmlFor={field.name} className="sr-only">
										Email address
									</FieldLabel>
									<Input
										required
										type="email"
										autoComplete="email"
										placeholder="you@example.com"
										id={field.name}
										name={field.name}
										value={field.state.value}
										onBlur={field.handleBlur}
										onChange={e => field.handleChange(e.target.value)}
										aria-invalid={isInvalid}
										onKeyDown={handleKeyDown}
									/>
									{isInvalid && <FieldError errors={field.state.meta.errors} />}
								</Field>
							)
						}}
					</form.Field>
				</FieldGroup>
			</div>
			<Button type="submit" variant={"default"} disabled={isPending} className="w-fit gap-2">
				{isPending ? (
					<>
						<Spinner />
						Sending...
					</>
				) : (
					<>
						<Send className="size-4" />
						<span>Send Unsubscribe Link</span>
					</>
				)}
			</Button>
		</form>
	)
}
