import { BodyText, Button, Email, Link, Paragraph, Title } from "@/emails/_components/email-parts"
import { emailColors } from "@/emails/_components/email-theme"

interface UnsubscribeEmailOptions {
	readonly unsubscribeUrl: string
	readonly serverUrl: string
}

export const unsubscribeEmailSubject = "Confirm Your Unsubscribe Request"

const finePrint = { small: true, color: emailColors.muted } as const

/** Asks the owner of an address to confirm they want to leave the newsletter. */
export const UnsubscribeEmail = ({ unsubscribeUrl, serverUrl }: UnsubscribeEmailOptions) =>
	Email({
		title: unsubscribeEmailSubject,
		preview: "Please confirm your request to unsubscribe from our newsletter",
		serverUrl,
		parts: [
			Title("Confirm Your Unsubscribe Request", { roomy: true }),
			BodyText(
				[
					"We received a request to unsubscribe your email address from our newsletter. To confirm this request, please click the button below.",
				],
				24,
			),
			BodyText(
				[
					"If you did not request to unsubscribe, you can safely ignore this email and you'll continue to receive our newsletters.",
				],
				24,
			),
			Button(unsubscribeUrl, "Confirm Unsubscribe", { roomy: true }),
			Paragraph(
				[
					"If the button above doesn't work, copy and paste this unsubscribe confirmation link into your browser:",
				],
				{ ...finePrint, after: 12 },
			),
			Paragraph([Link(unsubscribeUrl, "Confirm unsubscribe from the newsletter")], {
				small: true,
				after: 8,
			}),
			Paragraph([unsubscribeUrl], { ...finePrint, after: 24, breakAnywhere: true }),
			Paragraph(["This link will expire in 24 hours for security reasons."], {
				...finePrint,
				after: 24,
			}),
		],
	})
