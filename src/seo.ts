import { Array as Arr, String as Str } from "effect"
import { Head } from "effect/ui"
import { HtmlHead } from "effect/ui/html"
import { SITE_DESCRIPTION, SITE_ORIGIN, SITE_TITLE } from "@/utils/constants"

const DEFAULT_IMAGE = "/opengraph-image.png"

const imageType = (path: string) =>
	Str.endsWith(".png")(path)
		? "image/png"
		: Str.endsWith(".webp")(path)
			? "image/webp"
			: "image/jpeg"

interface PageHead {
	/** The page's own name, without the site's. */
	readonly title: string
	readonly description: string
	/** The page's address, such as `/relics`. */
	readonly path: string
	/** A 1200×630 PNG or JPEG for link previews. */
	readonly image?: string | undefined
	readonly imageAlt?: string | undefined
	readonly type?: "website" | "article"
}

const entries = ({
	title,
	description,
	path,
	image = DEFAULT_IMAGE,
	imageAlt = title,
	type = "website",
}: PageHead) => {
	const url = path === "/" ? SITE_ORIGIN : `${SITE_ORIGIN}${path}`
	const imageUrl = `${SITE_ORIGIN}${image}`

	return [
		Head.title(title),
		HtmlHead.meta({ name: "description", content: description }),
		HtmlHead.meta({ property: "og:description", content: description }),
		HtmlHead.meta({ property: "og:url", content: url }),
		HtmlHead.meta({ property: "og:type", content: type }),
		HtmlHead.meta({ property: "og:image", content: imageUrl }),
		HtmlHead.meta({
			property: "og:image:type",
			content: imageType(image),
		}),
		HtmlHead.meta({ property: "og:image:alt", content: imageAlt }),
		HtmlHead.meta({ name: "twitter:url", content: url }),
		HtmlHead.meta({ name: "twitter:description", content: description }),
		HtmlHead.meta({ name: "twitter:image", content: imageUrl }),
		HtmlHead.link({ rel: "canonical", href: url }),
	]
}

const socialTitles = HtmlHead.reduce(head => {
	if (head.title === undefined || !Arr.some(head.meta, meta => meta.property === "og:url")) {
		return head
	}

	return {
		...head,
		meta: [
			...head.meta,
			HtmlHead.meta({ property: "og:title", content: head.title }),
			HtmlHead.meta({ name: "twitter:title", content: head.title }),
		],
	}
})

/** What every page has in its `<head>`, for the app shell. */
export const siteHead = () => [
	Head.titleTemplate(title => (title === SITE_TITLE ? SITE_TITLE : `${title} - ${SITE_TITLE}`)),
	socialTitles,
	HtmlHead.lang("en"),
	HtmlHead.meta({ property: "og:locale", content: "en_US" }),
	HtmlHead.meta({ property: "og:site_name", content: SITE_TITLE }),
	HtmlHead.meta({ property: "og:email", content: "contact@codzombiesguides.com" }),
	HtmlHead.meta({ property: "og:image:width", content: "1200" }),
	HtmlHead.meta({ property: "og:image:height", content: "630" }),
	HtmlHead.meta({ name: "twitter:card", content: "summary_large_image" }),
]

export const homeHead = () =>
	entries({ title: SITE_TITLE, description: SITE_DESCRIPTION, path: "/" })

/** A page's title, description and link preview. */
export const pageHead = (page: PageHead) => entries(page)

/** For a page that search engines should leave out. */
export const noIndex = () => HtmlHead.meta({ name: "robots", content: "noindex" })

/** For an address that shows nothing. */
export const notFoundHead = () => [Head.title("Page not found"), noIndex()]
