import type { ZombieType } from "@/data/zombies"
import {
	BulletList,
	Button,
	Callout,
	Email,
	PreviewImage,
	Title,
} from "@/emails/_components/email-parts"
import { requireOpengraphImageUrl } from "@/utils/opengraph-image-url"

export interface ZombieReleaseOptions {
	readonly type: ZombieType
	/** Bestiary slug. Same id the site uses for the zombie Open Graph image. */
	readonly id: string
	readonly title: string
	readonly description: string
	readonly redirectUrl: string
	readonly unsubscribeUrl: string
	readonly serverUrl: string
}

export const zombieReleaseSubject = (type: ZombieType, title: string) =>
	`New ${type} Zombie Release: "${title}"`

export const ZombieReleaseEmail = ({
	type,
	id,
	title,
	description,
	redirectUrl,
	unsubscribeUrl,
	serverUrl,
}: ZombieReleaseOptions) =>
	Email({
		title: zombieReleaseSubject(type, title),
		preview: description,
		serverUrl,
		unsubscribeUrl,
		parts: [
			Title(`New ${type} Zombie Release`),
			PreviewImage(
				requireOpengraphImageUrl(serverUrl, "zombies", id),
				`Preview card for the ${title} ${type} zombie`,
			),
			Callout(title, description),
			BulletList("What you can expect from this breakdown:", [
				"How fast they move and how to counteract it",
				"What elements they are weak against",
				"Detailed descriptions of their attacks",
				"When and how they spawn",
				"How to defeat them effectively",
			]),
			Button(redirectUrl, "View the Full Breakdown"),
		],
	})
