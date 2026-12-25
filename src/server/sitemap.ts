import { Array as Arr, Option, Number as Num } from "effect"
import { AppRoute } from "@/routes"
import { type Entry, guidePages } from "@/server/guide-pages"
import { SITE_ORIGIN } from "@/utils/constants"
import { dateFrom } from "@/utils/system-time"

const url = (address: string, ...details: ReadonlyArray<string>) =>
	Arr.join(
		[
			"  <url>",
			...Arr.map([`<loc>${address}</loc>`, ...details], line => `    ${line}`),
			"  </url>",
		],
		"\n",
	)

const modified = (time: number) => `<lastmod>${dateFrom(time).toISOString()}</lastmod>`

/** Every page search engines should know about. */
export const makeSitemap = () => {
	const { mainQuests, sideQuests, relics, zombies, maps } = guidePages()

	const newest = Arr.map(
		Arr.getSomes(Arr.map([mainQuests, sideQuests, zombies, relics], Arr.head)),
		entry => entry.lastModified,
	)

	/** A listing, dated by its newest guide, then its guides. */
	const section = (path: string, entries: ReadonlyArray<Entry>) => [
		url(
			`${SITE_ORIGIN}${path}`,
			...Option.match(Arr.head(entries), {
				onNone: () => [],
				onSome: ({ lastModified }) => [modified(lastModified)],
			}),
		),
		"  ",
		...Arr.map(entries, entry => url(`${SITE_ORIGIN}${entry.path}`, modified(entry.lastModified))),
	]

	return Arr.join(
		[
			`<?xml version="1.0" encoding="UTF-8"?>`,
			`<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">`,
			Arr.match(newest, {
				onEmpty: () => url(SITE_ORIGIN),
				onNonEmpty: times => url(SITE_ORIGIN, modified(Arr.max(times, Num.Order))),
			}),
			...section(AppRoute.MainQuests.href(), mainQuests),
			...section(AppRoute.SideQuests.href(), sideQuests),
			...section(AppRoute.Bestiary.href(), zombies),
			url(`${SITE_ORIGIN}${AppRoute.Maps.href()}`, "<changefreq>monthly</changefreq>"),
			"  ",
			...Arr.map(maps, path => url(`${SITE_ORIGIN}${path}`)),
			...section(AppRoute.Relics.href(), relics),
			"</urlset>",
		],
		"\n",
	)
}
