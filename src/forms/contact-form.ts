import { makeFormDialog } from "@/forms/form-dialog"
import { requiredEmail } from "@/forms/rules"
import { FormSubmission } from "@/forms/send-form"

export const ContactDialog = makeFormDialog({
	name: "ContactForm",
	title: "Contact Us",
	description: "Get in touch with the people behind Call of Duty: Zombies Guides.",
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
})
