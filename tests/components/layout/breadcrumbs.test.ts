import { Data } from "effect"
import { describe, expect, test } from "vite-plus/test"
import { type TrailPiece, collapsedTrail } from "@/components/layout/breadcrumbs"

const { Link, Ellipsis } = Data.taggedEnum<TrailPiece>()

const crumb = (title: string) => ({ href: `/${title}`, title })

describe("collapsedTrail", () => {
	test("keeps a trail of one or two links whole", () => {
		const links = [crumb("Maps"), crumb("Terminus")] as const

		expect(collapsedTrail([])).toEqual([])
		expect(collapsedTrail(links)).toEqual([Link({ link: links[0] }), Link({ link: links[1] })])
	})

	test("folds what is between the first and the last link", () => {
		const links = [
			crumb("Side Quests"),
			crumb("BO6"),
			crumb("Reckoning"),
			crumb("Free Perk"),
		] as const

		expect(collapsedTrail(links)).toEqual([
			Link({ link: links[0] }),
			Ellipsis({ links: [links[1], links[2]] }),
			Link({ link: links[3] }),
		])
	})

	test("folds the first link too when the last one is long", () => {
		const links = [crumb("Relics"), crumb("BO6"), crumb("Super Long Relic Name Here")] as const

		expect(collapsedTrail(links)).toEqual([
			Ellipsis({ links: [links[0], links[1]] }),
			Link({ link: links[2] }),
		])
	})
})
