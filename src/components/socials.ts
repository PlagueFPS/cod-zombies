import type { Styled } from "@/types/ui"
import type { Html } from "effect/ui/html"
import { cn } from "cn"
import { Array as Arr } from "effect"
import { ExternalLink } from "@/components/external-link"
import { DiscordSVG } from "@/components/icons/discord-svg"
import { GitHubSVG } from "@/components/icons/github-svg"
import { RedditSVG } from "@/components/icons/reddit-svg"
import { XSVG } from "@/components/icons/x-svg"
import { Separator } from "@/components/ui/separator"

const socials = [
	{
		title: "Twitter",
		label: "Check out our Twitter profile",
		href: "https://x.com/CodZombiesGuide",
		logo: XSVG,
	},
	{
		title: "Discord",
		label: "Join the Official Call of Duty Discord",
		href: "https://discord.gg/callofduty",
		logo: DiscordSVG,
	},
	{
		title: "Reddit",
		label: "Join the Official Call of Duty: Zombies Subreddit",
		href: "https://www.reddit.com/r/CODZombies/",
		logo: RedditSVG,
	},
	{
		title: "GitHub",
		label: "Checkout our GitHub repository",
		href: "https://github.com/plagueoss/codzombiesguides",
		logo: GitHubSVG,
	},
]

export const Socials = <M>(h: Html.H<M>, { class: className }: Styled = {}) =>
	h.div.class(cn("flex items-center gap-3 text-muted-foreground", className)).children(
		...Arr.flatMap(socials, ({ title, label, href, logo }, index) => [
			index > 0 && Separator(h, { orientation: "vertical", class: cn("min-h-5") }),
			ExternalLink(h, { href, class: cn("text-muted-foreground hover:text-primary") })
				.attrs({ title, "aria-label": label })
				.children(logo(h, { class: cn("size-5") })),
		]),
	)
