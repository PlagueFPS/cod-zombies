import {
	BodyText,
	BulletList,
	Button,
	Email,
	Link,
	Strong,
	Title,
} from "@/emails/_components/email-parts"
import { DATE_OPTIONS } from "@/utils/constants"
import { nowDate } from "@/utils/system-time"

interface PolicyUpdateEmailOptions {
	readonly unsubscribeUrl: string
	readonly serverUrl: string
	readonly bullets: ReadonlyArray<string>
}

export const policyUpdateSubject = "Privacy Policy Update"

export const policyUpdatePreview = "Important update to our Privacy Policy"

/** Announces changes to the privacy policy, which take effect a month from today. */
export const PolicyUpdateEmail = ({
	unsubscribeUrl,
	serverUrl,
	bullets,
}: PolicyUpdateEmailOptions) => {
	const effectiveOn = nowDate()
	effectiveOn.setMonth(effectiveOn.getMonth() + 1)
	const effectiveDate = effectiveOn.toLocaleDateString("en-US", DATE_OPTIONS)

	return Email({
		title: policyUpdateSubject,
		preview: policyUpdatePreview,
		serverUrl,
		unsubscribeUrl,
		parts: [
			Title("Privacy Policy Update"),
			BodyText(["Hello,"], 16),
			BodyText(
				[
					"We're writing to inform you about important changes to our Privacy Policy. These updates will take effect on ",
					Strong(effectiveDate),
					".",
				],
				16,
			),
			BodyText(
				[
					"We've updated our Privacy Policy to provide more transparency about how we collect, use, and protect your personal information. These changes reflect our ongoing commitment to safeguarding your privacy and ensuring compliance with evolving privacy regulations.",
				],
				16,
			),
			BulletList("Changes in this update", bullets),
			BodyText(
				[
					"We encourage you to review the complete Privacy Policy. ",
					Strong(
						`By continuing to use our services after ${effectiveDate}, you acknowledge these updates.`,
					),
				],
				24,
			),
			Button(`${serverUrl}/privacy-policy`, "Review Privacy Policy"),
			BodyText(
				[
					"If you have any questions about our Privacy Policy, please contact our team at ",
					Link("mailto:contact@codzombiesguides.com", "contact@codzombiesguides.com"),
					". We value your trust and are committed to protecting your privacy.",
				],
				32,
			),
			BodyText(["Best regards,"], 0),
			BodyText(["The Call of Duty: Zombies Guides Team"], 32),
		],
	})
}
