import { BodyText, Button, Email, Link, Paragraph, Title } from "@/emails/_components/email-parts"
import { emailColors } from "@/emails/_components/email-theme"

interface SubscribeEmailOptions {
	readonly subscribeUrl: string
	readonly serverUrl: string
}

export const subscribeEmailSubject = "Confirm Your Subscribe Request"

const finePrint = { small: true, color: emailColors.muted } as const

/** Asks the owner of an address to confirm they want the newsletter. */
export const SubscribeEmail = ({ subscribeUrl, serverUrl }: SubscribeEmailOptions) =>
	Email({
		title: subscribeEmailSubject,
		preview: "Please confirm your request to subscribe to our newsletter",
		serverUrl,
		parts: [
			Title("Confirm Your Subscribe Request", { roomy: true }),
			BodyText(
				[
					"We received a request to subscribe your email address to our newsletter. To confirm this request, please click the button below.",
				],
				24,
			),
			BodyText(
				[
					"If you did not request to subscribe, you can safely ignore this email and you'll not receive our newsletters.",
				],
				24,
			),
			Button(subscribeUrl, "Confirm Subscribe", { roomy: true }),
			Paragraph(
				[
					"If the button above doesn't work, copy and paste this subscription confirmation link into your browser:",
				],
				{ ...finePrint, after: 12 },
			),
			Paragraph([Link(subscribeUrl, "Confirm your newsletter subscription")], {
				small: true,
				after: 8,
			}),
			Paragraph([subscribeUrl], { ...finePrint, after: 24, breakAnywhere: true }),
			Paragraph(["This link will expire in 24 hours for security reasons."], {
				...finePrint,
				after: 24,
			}),
		],
	})
