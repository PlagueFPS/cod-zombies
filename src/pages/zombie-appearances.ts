import type { AmmoModKey } from "@/data/ammo-mods"
import { Array as Arr, Option } from "effect"
import { type GameKey, getGameByKey } from "@/data/games"
import { getMapByKey } from "@/data/maps"
import { getZombieWeaknesses, type Zombie } from "@/data/zombies"
import { sortDates } from "@/utils/shared-functions"

/** A game a zombie is in: the maps it is on there, and its weaknesses in that game. */
export interface Appearance {
	readonly game: { readonly id: GameKey; readonly title: string; readonly releaseDate: string }
	readonly maps: ReadonlyArray<{ readonly id: string; readonly title: string }>
	readonly weaknesses: ReadonlyArray<AmmoModKey>
}

/** One entry per game, newest first. */
export const appearancesOf = (zombie: Zombie): ReadonlyArray<Appearance> => {
	const maps = Arr.getSomes(Arr.map(zombie.maps, getMapByKey))

	const appearances = Arr.getSomes(
		Arr.map(Arr.dedupe([...zombie.games, ...Arr.map(maps, ({ game }) => game)]), id =>
			getGameByKey(id).pipe(
				Option.map(({ title, releaseDate }) => ({
					game: { id, title, releaseDate },
					maps: Arr.filter(maps, ({ game }) => game === id),
					weaknesses: getZombieWeaknesses(zombie, id),
				})),
			),
		),
	)

	return [...appearances].sort((a, b) => sortDates(b.game.releaseDate, a.game.releaseDate))
}

/**
 * One game and at most one map is exactly what the eyebrow above the title already says, so the
 * section would only repeat it.
 */
export const showsAppearances = (appearances: ReadonlyArray<Appearance>) =>
	appearances.length > 1 || Arr.some(appearances, ({ maps }) => maps.length > 1)

/** The newest games shown before the rest fold away. */
export const VISIBLE_APPEARANCES = 4

/** Folds only when it hides at least two rows: a button to reveal one row costs as much as the row. */
export const foldsAppearances = (count: number) => count - VISIBLE_APPEARANCES >= 2
