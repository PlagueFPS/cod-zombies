import { useForm } from "@tanstack/react-form"
import { useHotkey } from "@tanstack/react-hotkeys"
import { useServerFn } from "@tanstack/react-start"
import { cn } from "cn"
import { useRef, useTransition } from "react"
import { toast } from "sonner"
import { Shortcut } from "@/components/shortcut"
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field"
import {
	InputGroup,
	InputGroupAddon,
	InputGroupButton,
	InputGroupInput,
} from "@/components/ui/input-group"
import { Spinner } from "@/components/ui/spinner"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { subscribeToNewsletter } from "@/data/server-functions/email"
import { StandardNewsletterFormSchema } from "@/utils/validation-schemas"

export function NewsletterForm() {
	const [isPending, startTransition] = useTransition()
	const inputRef = useRef<HTMLInputElement>(null)
	const subscribe = useServerFn(subscribeToNewsletter)

	const form = useForm({
		defaultValues: {
			email: "",
		},
		validators: {
			onBlur: StandardNewsletterFormSchema,
		},
		onSubmit: ({ value }) => {
			startTransition(async () => {
				const result = await subscribe({ data: value })

				if (result.success) {
					toast.success("We've received your request", {
						description: result.message,
						duration: 5000,
						position: "bottom-center",
					})

					form.reset()
				} else {
					toast.error("Failed to subscribe to newsletter", {
						description: result.message,
						duration: 5000,
						position: "bottom-center",
					})
				}
			})
		},
	})

	useHotkey("Mod+Enter", () => form.handleSubmit(), { target: inputRef })

	const handleSubmit = (e: React.SubmitEvent<HTMLFormElement>) => {
		e.preventDefault()
		void form.handleSubmit()
	}

	return (
		<form id="newsletter-form" onSubmit={handleSubmit} className="w-full space-y-4">
			<div className="space-y-2">
				<div className="relative">
					<FieldGroup>
						<form.Field name="email">
							{field => {
								const isInvalid = field.state.meta.isTouched && !field.state.meta.isValid

								return (
									<Field data-invalid={isInvalid}>
										<FieldLabel htmlFor={field.name} className="sr-only">
											Email Address
										</FieldLabel>
										<InputGroup>
											<InputGroupInput
												required
												type="email"
												autoComplete="email"
												placeholder="you@example.com"
												ref={inputRef}
												id={field.name}
												name={field.name}
												value={field.state.value}
												onBlur={field.handleBlur}
												onChange={e => field.handleChange(e.target.value)}
												aria-invalid={isInvalid}
												className="rounded-sm pr-20"
											/>
											<InputGroupAddon align="inline-end">
												<Tooltip>
													<TooltipTrigger
														render={
															<InputGroupButton
																type="submit"
																form="newsletter-form"
																variant="default"
																disabled={isPending}
																aria-disabled={isPending}
															/>
														}
													>
														{/* The label keeps its place while pending and the spinner sits over it, so the button never resizes. */}
														<span className="relative inline-flex items-center justify-center">
															<span className={cn({ invisible: isPending })}>Subscribe</span>
															{isPending && <Spinner className="absolute" />}
														</span>
													</TooltipTrigger>
													<TooltipContent side="top" sideOffset={6}>
														<div className="flex items-center gap-1">
															<Shortcut shortcut="Mod+Enter" size="sm" />
															<span>to subscribe</span>
														</div>
													</TooltipContent>
												</Tooltip>
											</InputGroupAddon>
										</InputGroup>
										{isInvalid && <FieldError errors={field.state.meta.errors} />}
									</Field>
								)
							}}
						</form.Field>
					</FieldGroup>
				</div>
			</div>
		</form>
	)
}
