import { cn } from "cn"
import { Skeleton } from "@/components/ui/skeleton"
import { PrivacyPolicyShell } from "@/pages/privacy-policy-shell"
import { staticPage } from "@/pages/static-page"

export const PrivacyPolicyLoading = staticPage({
	name: "PrivacyPolicyLoading",
	head: [],
	view: h =>
		PrivacyPolicyShell(h, {
			updated: h.span
				.class(cn("text-sm text-muted-foreground"))
				.children("Last Updated: ", Skeleton(h, { class: cn("inline-block h-2.5 w-20") })),
			body: Skeleton(h, { class: cn("h-[150dvh] w-full max-w-176 dark:bg-accent/50") }),
		}).attr("aria-busy", "true"),
})
