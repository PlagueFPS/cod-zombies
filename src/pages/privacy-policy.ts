import type { Guide } from "@/guides/guide"
import { LastUpdated } from "@/components/last-updated"
import { guideBody } from "@/guides/guide-body"
import { loadGuide } from "@/guides/load-guide"
import { pageHead } from "@/page-head"
import { PrivacyPolicyShell } from "@/pages/privacy-policy-shell"
import { staticPage } from "@/pages/static-page"
import { AppRoute } from "@/routes"

const documents = import.meta.glob<Guide>("../content/legal/*.md", { import: "default" })

const path = AppRoute.PrivacyPolicy.href()

const privacyPolicyPage = (guide: Guide) => {
	const Body = guideBody(guide)

	return staticPage({
		name: "PrivacyPolicyPage",
		head: pageHead({
			title: "Privacy Policy",
			description:
				"Learn about how we collect, use, and protect your personal information. Our privacy policy outlines our commitment to safeguarding your data and privacy rights.",
			path,
		}),
		view: h =>
			PrivacyPolicyShell(h, {
				updated: h.span
					.class("text-sm text-muted-foreground")
					.children(LastUpdated(h, { props: { lastModified: guide.lastModified } })),
				body: Body(h, {}),
			}),
	})
}

export const loadPrivacyPolicyPage = () =>
	loadGuide(documents, "content/legal/privacy-policy").then(privacyPolicyPage)
