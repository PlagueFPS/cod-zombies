import { String as Str } from "effect"
import { AppRoute } from "@/routes"

export interface NavRoute {
	readonly title: string
	readonly href: string
}

export const NAV_ROUTES: ReadonlyArray<NavRoute> = [
	{ title: "Main Quests", href: AppRoute.MainQuests.href() },
	{ title: "Side Quests", href: AppRoute.SideQuests.href() },
	{ title: "Relics", href: AppRoute.Relics.href() },
	{ title: "Bestiary", href: AppRoute.Bestiary.href() },
	{ title: "Maps", href: AppRoute.Maps.href() },
]

/** The attributes of a link to a section while the page at `path` is inside it. */
export const currentSection = (href: string, path: string) => {
	const isCurrent = path === href || Str.startsWith(`${href}/`)(path)

	return isCurrent ? ({ "aria-current": "page", "data-active": "" } as const) : {}
}
