import {
	BulletList,
	Button,
	Callout,
	Email,
	PreviewImage,
	Title,
} from "@/emails/_components/email-parts"
import { requireOpengraphImageUrl } from "@/utils/opengraph-image-url"

export interface QuestReleaseOptions {
	readonly type: "Main" | "Side"
	/** Map id for a main quest, or side-quest id. Same slug the site uses for the Open Graph image. */
	readonly id: string
	readonly title: string
	readonly description: string
	readonly redirectUrl: string
	readonly unsubscribeUrl: string
	readonly serverUrl: string
	readonly bullets: ReadonlyArray<string>
}

const opengraph = {
	Main: { kind: "main-quests", label: "main" },
	Side: { kind: "side-quests", label: "side" },
} as const

export const questReleaseSubject = (type: QuestReleaseOptions["type"], title: string) =>
	`New ${type} Quest Guide: "${title}"`

export const QuestReleaseEmail = ({
	type,
	id,
	title,
	description,
	redirectUrl,
	unsubscribeUrl,
	serverUrl,
	bullets,
}: QuestReleaseOptions) => {
	const { kind, label } = opengraph[type]

	return Email({
		title: questReleaseSubject(type, title),
		preview: description,
		serverUrl,
		unsubscribeUrl,
		parts: [
			Title(`New ${type} Quest Guide`),
			PreviewImage(
				requireOpengraphImageUrl(serverUrl, kind, id),
				`Preview card for the ${title} ${label} quest guide`,
			),
			Callout(title, description),
			BulletList("What you can expect from this guide:", bullets),
			Button(redirectUrl, "Read the Full Guide"),
		],
	})
}
