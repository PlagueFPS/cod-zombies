import type { Guide } from "@/guides/guide"
import { cn } from "cn"
import { LastUpdated } from "@/components/last-updated"
import { GuideBody } from "@/guides/guide-body"
import { guides } from "@/guides/guide-query"
import { PrivacyPolicyShell } from "@/pages/privacy-policy-shell"
import { staticPage } from "@/pages/static-page"
import { AppRoute } from "@/routes"
import { pageHead } from "@/seo"

const path = AppRoute.PrivacyPolicy.href()

const privacyPolicyPage = (guide: Guide) =>
	staticPage({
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
					.class(cn("text-sm text-muted-foreground"))
					.children(LastUpdated(h, { props: { lastModified: guide.lastModified } })),
				body: GuideBody(h, { props: { guide } }),
			}),
	})

export const loadPrivacyPolicyPage = () =>
	guides.load("content/legal/privacy-policy").then(privacyPolicyPage)
