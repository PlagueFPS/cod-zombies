import { cn } from "cn"
import { Mail } from "lucide"
import { Icon } from "@/components/icon"
import { TooltipShortcut } from "@/components/tooltip-shortcut"
import { Button } from "@/components/ui/button"
import { Tooltip } from "@/components/ui/tooltip"
import { makeFormDialog } from "@/forms/form-dialog"
import { requiredEmail } from "@/forms/rules"
import { FormSubmission } from "@/forms/send-form"

export const ContactForm = makeFormDialog({
	name: "ContactForm",
	title: "Contact Us",
	description: "Get in touch with the people behind Call of Duty: Zombies Guides.",
	hotkey: "C",
	submitLabel: "Submit Contact Form",
	pendingLabel: "Sending...",
	sentTitle: "Contact form submitted!",
	failedTitle: "Failed to submit contact form!",
	fields: {
		name: {
			label: "Name",
			description: "Name you want to be addressed by.",
			placeholder: "Enter your name",
			type: "text",
			reserveErrorLine: false,
			requiredError: "Please enter your name.",
		},
		email: {
			label: "Email",
			description: "Email you want to be contacted at.",
			placeholder: "you@example.com",
			type: "email",
			reserveErrorLine: false,
			requiredError: requiredEmail.required,
			rules: requiredEmail.rules,
		},
		message: {
			label: "Message",
			description: "Message you want to send.",
			placeholder: "Enter your message",
			type: "message",
			reserveErrorLine: false,
			requiredError: "Please enter a message.",
		},
	},
	toSubmission: values => FormSubmission.Contact(values),
	trigger: (h, { class: className, opens }) =>
		Tooltip(h, {
			key: "trigger",
			trigger: opens(
				Button(h, {
					variant: "outline",
					size: "sm",
					class: cn("flex gap-2 rounded-sm text-muted-foreground", className),
				}),
			).children(Icon(h, Mail, "size-5"), "Contact Us"),
			content: TooltipShortcut(h, { keys: "C" }),
		}),
})
