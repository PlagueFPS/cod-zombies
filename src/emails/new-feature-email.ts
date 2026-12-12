import { Array as Arr } from "effect"
import { BodyText, Email, GuideLink, Strong, Title } from "@/emails/_components/email-parts"
import { emailColors } from "@/emails/_components/email-theme"
import { SITE_ORIGIN } from "@/utils/constants"
import { requireOpengraphImageUrl } from "@/utils/opengraph-image-url"

interface NewFeatureEmailOptions {
	readonly unsubscribeUrl: string
}

export const featureUpdateSubject = "New Main Quest Guides: Advanced Warfare"

export const featureUpdatePreview =
	"Main quest guides for every Advanced Warfare map are now available."

const advancedWarfareMainQuests = [
	{ mapId: "outbreak-aw", mapTitle: "Outbreak (AW)", questTitle: "Game Over, Man!" },
	{ mapId: "infection", mapTitle: "Infection", questTitle: "MEAT IS MURDER" },
	{ mapId: "carrier", mapTitle: "Carrier", questTitle: "Flotsam & Jetsam" },
	{ mapId: "descent", mapTitle: "Descent", questTitle: "Reunion" },
] as const

/** The current announcement. Its copy is rewritten for each one. */
export const NewFeatureEmail = ({ unsubscribeUrl }: NewFeatureEmailOptions) =>
	Email({
		title: featureUpdateSubject,
		preview: featureUpdatePreview,
		serverUrl: SITE_ORIGIN,
		unsubscribeUrl,
		parts: [
			Title("Advanced Warfare Main Quests Are Now Available"),
			BodyText(
				[
					"Main quest guides for ",
					Strong("Advanced Warfare", emailColors.accent),
					" are now on the site. Follow each Exo Zombies walkthrough from setup to the final encounter across all four maps.",
				],
				24,
			),
			...Arr.map(advancedWarfareMainQuests, ({ mapId, mapTitle, questTitle }) => {
				const label = `${questTitle} for ${mapTitle}`

				return GuideLink({
					href: `${SITE_ORIGIN}/main-quests/advanced-warfare/${mapId}`,
					label,
					image: requireOpengraphImageUrl(SITE_ORIGIN, "main-quests", mapId),
					alt: `Open the ${label} main quest guide`,
				})
			}),
		],
	})
