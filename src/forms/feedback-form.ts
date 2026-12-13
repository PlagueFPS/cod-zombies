import { cn } from "cn"
import { MessageCircleHeart } from "lucide"
import { Icon } from "@/components/icon"
import { Shortcut } from "@/components/shortcut"
import { Button } from "@/components/ui/button"
import { makeFormDialog } from "@/forms/form-dialog"
import { optionalEmail } from "@/forms/rules"
import { FormSubmission } from "@/forms/send-form"

export const FeedbackForm = makeFormDialog({
	name: "FeedbackForm",
	title: "Feedback Submission",
	description: "Submit feedback to help us improve the site.",
	hideDescription: true,
	hotkey: "F",
	submitLabel: "Submit Feedback",
	pendingLabel: "Submitting...",
	sentTitle: "Feedback submitted successfully!",
	failedTitle: "Failed to submit feedback!",
	fields: {
		email: {
			label: "Email (optional)",
			description: "Email you want to be contacted at in case we need to follow up.",
			placeholder: "you@example.com",
			type: "email",
			autocomplete: "email",
			reserveErrorLine: true,
			...optionalEmail,
		},
		feedback: {
			label: "Message",
			description: "Please provide as much detail as possible.",
			placeholder: "What can we improve?",
			type: "message",
			messageClass: "min-h-24",
			reserveErrorLine: true,
			requiredError: "Feedback is required.",
		},
	},
	toSubmission: ({ email, feedback }) =>
		FormSubmission.Feedback({ title: "Feedback Form Submission", email, feedback }),
	trigger: (h, { class: className, opens }) =>
		opens(
			Button(h, {
				variant: "outline",
				size: "sm",
				class: cn("flex gap-2 rounded-sm text-muted-foreground", className),
			}),
		).children(
			Icon(h, MessageCircleHeart, "size-5"),
			"Feedback",
			Shortcut(h, { keys: "F", class: "hidden lg:inline-flex" }),
		),
})
