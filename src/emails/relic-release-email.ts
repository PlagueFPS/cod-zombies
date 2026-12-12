import type { RelicType } from "@/data/relics"
import {
	BulletList,
	Button,
	Callout,
	Email,
	PreviewImage,
	Title,
} from "@/emails/_components/email-parts"
import { requireOpengraphImageUrl } from "@/utils/opengraph-image-url"

export interface RelicReleaseOptions {
	readonly type: RelicType
	/** Relic id. Same slug the site uses for the relic Open Graph image. */
	readonly id: string
	readonly title: string
	/** Relic effect, stored as `description` on the relic. */
	readonly description: string
	readonly redirectUrl: string
	readonly unsubscribeUrl: string
	readonly serverUrl: string
	readonly bullets: ReadonlyArray<string>
}

export const relicReleaseSubject = (type: RelicType, title: string) =>
	`New ${type} Relic Guide: "${title}"`

export const RelicReleaseEmail = ({
	type,
	id,
	title,
	description,
	redirectUrl,
	unsubscribeUrl,
	serverUrl,
	bullets,
}: RelicReleaseOptions) =>
	Email({
		title: relicReleaseSubject(type, title),
		preview: description,
		serverUrl,
		unsubscribeUrl,
		parts: [
			Title(`New ${type} Relic Guide`),
			PreviewImage(
				requireOpengraphImageUrl(serverUrl, "relics", id),
				`Preview card for the ${title} relic guide`,
			),
			Callout(title, `Effect: ${description}`),
			BulletList("What you can expect from this guide:", bullets),
			Button(redirectUrl, "Read the Full Guide"),
		],
	})
