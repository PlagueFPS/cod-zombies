import { runMain } from "@effect/platform-bun/BunRuntime"
import { layer as BunServicesLayer } from "@effect/platform-bun/BunServices"
import { Array as Arr, Effect, Option, Path, Predicate, Semaphore } from "effect"
import { Command, Flag } from "effect/cli"
import { getMapByKey, getMapsWithMainQuest } from "@/data/maps"
import { getRelicByKey, getRelics } from "@/data/relics"
import { getSideQuestByKey, getSideQuests } from "@/data/side-quests"
import { getZombieByKey, getZombies } from "@/data/zombies"
import { writeOgFile } from "@/scripts/og/manifest"
import { generateMainQuestImage, generateSideQuestImage } from "@/scripts/og/quest-cards"
import { generateRelicImage } from "@/scripts/og/relic-card"
import { ImageGenerationError, OG_IMAGE_SIZE, OgCliError } from "@/scripts/og/shared"
import { generateZombieImage } from "@/scripts/og/zombie-card"

export {
	generateMainQuestImage,
	generateRelicImage,
	generateSideQuestImage,
	generateZombieImage,
	ImageGenerationError,
	OG_IMAGE_SIZE,
	OgCliError,
	writeOgFile,
}

// Content dates are calendar days ("2026-09-18"). Format them in UTC so a run in another
// time zone doesn't print the day before.
process.env.TZ = "UTC"

const DEFAULT_OUTPUT_BASE = "public/opengraph-images"

const mapSlugFlag = Flag.optional(Flag.String("map")).pipe(
	Flag.withAlias("m"),
	Flag.withDescription(
		"Map slug: one main-quest OG image when used alone, or filter for --zombies / --quests / --relics (batch only).",
	),
)

const mapsFlag = Flag.Boolean("maps").pipe(
	Flag.optional,
	Flag.withDescription("Generate OG images for every map that has a main quest."),
)

const questFlag = Flag.optional(Flag.String("quest")).pipe(
	Flag.withAlias("q"),
	Flag.withDescription("Side quest slug for one OG image."),
)

const questsFlag = Flag.Boolean("quests").pipe(
	Flag.optional,
	Flag.withDescription(
		"Generate OG images for all side quests (optional --map / -m limits to that map).",
	),
)

const zombieFlag = Flag.optional(Flag.String("zombie")).pipe(
	Flag.withAlias("z"),
	Flag.withDescription("Zombie slug for one OG image."),
)

const zombiesFlag = Flag.Boolean("zombies").pipe(
	Flag.optional,
	Flag.withDescription(
		"Generate OG images for all zombies (optional --map / -m limits to zombies that were released on that map).",
	),
)

const relicFlag = Flag.optional(Flag.String("relic")).pipe(
	Flag.withAlias("r"),
	Flag.withDescription("Relic slug for one OG image."),
)

const relicsFlag = Flag.Boolean("relics").pipe(
	Flag.optional,
	Flag.withDescription(
		"Generate OG images for all relics (optional --map / -m limits to relics on that map).",
	),
)

const outputDirFlag = Flag.Directory("output-dir").pipe(
	Flag.withDefault(DEFAULT_OUTPUT_BASE),
	Flag.withAlias("o"),
	Flag.withDescription(
		`Base output directory (default: ${DEFAULT_OUTPUT_BASE}). Images go to <dir>/<content-type>/<slug>.jpg`,
	),
)

export const generateOgCommand = Command.make(
	"generate-og-images",
	{
		mapFlag: mapSlugFlag,
		mapsFlag: mapsFlag,
		questFlag: questFlag,
		questsFlag: questsFlag,
		zombieFlag: zombieFlag,
		zombiesFlag: zombiesFlag,
		relicFlag: relicFlag,
		relicsFlag: relicsFlag,
		outputDirFlag: outputDirFlag,
	},
	({
		mapFlag,
		mapsFlag,
		questFlag,
		questsFlag,
		zombieFlag,
		zombiesFlag,
		relicFlag,
		relicsFlag,
		outputDirFlag,
	}) =>
		Effect.gen(function* () {
			const path = yield* Path.Path
			const outputBase = path.resolve(outputDirFlag)
			const manifestLock = yield* Semaphore.make(1)

			const mapsEnabled = Option.contains(mapsFlag, true)
			const questsEnabled = Option.contains(questsFlag, true)
			const zombiesEnabled = Option.contains(zombiesFlag, true)
			const relicsEnabled = Option.contains(relicsFlag, true)

			const zombieFamily = zombiesEnabled || Option.isSome(zombieFlag)
			const questFamily = questsEnabled || Option.isSome(questFlag)
			const relicFamily = relicsEnabled || Option.isSome(relicFlag)

			const mainFamily =
				mapsEnabled || (Option.isSome(mapFlag) && !zombieFamily && !questFamily && !relicFamily)

			const modeCount =
				(zombieFamily ? 1 : 0) +
				(questFamily ? 1 : 0) +
				(relicFamily ? 1 : 0) +
				(mainFamily ? 1 : 0)

			if (modeCount !== 1) {
				return yield* OgCliError.make({
					message:
						"Specify exactly one target: --maps, --map <id>, --quests [--map <id>], --quest <id>, --zombies [--map <id>], --zombie <id>, --relics [--map <id>], or --relic <id>.",
				})
			}

			if (zombieFamily) {
				if (zombiesEnabled && Option.isSome(zombieFlag)) {
					return yield* OgCliError.make({
						message: "Use either --zombies or --zombie <id>, not both.",
					})
				}

				if (Option.isSome(zombieFlag) && Option.isSome(mapFlag)) {
					return yield* OgCliError.make({
						message: "--map is only valid with --zombies (batch), not with --zombie <id>.",
					})
				}

				if (Option.isSome(zombieFlag)) {
					const zombie = yield* getZombieByKey(zombieFlag.value).pipe(Effect.fromOption)

					const ogImage = yield* generateZombieImage(zombie)
					yield* writeOgFile(outputBase, "zombies", zombie.id, ogImage)

					return
				}

				const zombies = Option.match(mapFlag, {
					onNone: () => getZombies(),
					onSome: mapKey =>
						Arr.filter(getZombies(), z => Arr.head(z.maps).valueOrUndefined === mapKey),
				})

				if (!(Predicate.isNotNullish(zombies.length) && Predicate.isTruthy(zombies.length))) {
					return yield* OgCliError.make({
						message: Option.match(mapFlag, {
							onNone: () => "No zombies found in the catalog.",
							onSome: mapKey => `No zombies found for map ${mapKey}`,
						}),
					})
				}

				yield* Effect.forEach(
					zombies,
					z =>
						Effect.gen(function* () {
							const ogImage = yield* generateZombieImage(z)
							yield* manifestLock.withPermits(1)(writeOgFile(outputBase, "zombies", z.id, ogImage))
						}),
					{ concurrency: 8 },
				)

				return
			}

			if (relicFamily) {
				if (relicsEnabled && Option.isSome(relicFlag)) {
					return yield* OgCliError.make({
						message: "Use either --relics or --relic <id>, not both.",
					})
				}

				if (Option.isSome(relicFlag) && Option.isSome(mapFlag)) {
					return yield* OgCliError.make({
						message: "--map is only valid with --relics (batch), not with --relic <id>.",
					})
				}

				if (Option.isSome(relicFlag)) {
					const relic = yield* getRelicByKey(relicFlag.value).pipe(Effect.fromOption)

					if (Option.getOrUndefined(relic.state) === "Coming Soon") {
						return yield* OgCliError.make({
							message: `Relic "${relicFlag.value}" is not available (Coming Soon).`,
						})
					}

					const ogImage = yield* generateRelicImage(relic)
					yield* writeOgFile(outputBase, "relics", relic.id, ogImage)

					return
				}

				const relics = mapFlag.pipe(
					Option.match({
						onNone: () => getRelics(),
						onSome: mapKey => Arr.filter(getRelics(), r => r.map === mapKey),
					}),
					Arr.filter(r => Option.getOrUndefined(r.state) !== "Coming Soon"),
				)

				if (!(Predicate.isNotNullish(relics.length) && Predicate.isTruthy(relics.length))) {
					return yield* OgCliError.make({
						message: Option.match(mapFlag, {
							onNone: () => "No published relics found in the catalog.",
							onSome: mapKey => `No published relics found for map ${mapKey}`,
						}),
					})
				}

				yield* Effect.forEach(
					relics,
					r =>
						Effect.gen(function* () {
							const ogImage = yield* generateRelicImage(r)
							yield* manifestLock.withPermits(1)(writeOgFile(outputBase, "relics", r.id, ogImage))
						}),
					{ concurrency: 8 },
				)

				return
			}

			if (questFamily) {
				if (questsEnabled && Option.isSome(questFlag)) {
					return yield* OgCliError.make({
						message: "Use either --quests or --quest <id>, not both.",
					})
				}

				if (Option.isSome(questFlag) && Option.isSome(mapFlag)) {
					return yield* OgCliError.make({
						message: "--map is only valid with --quests (batch), not with --quest <id>.",
					})
				}

				if (Option.isSome(questFlag)) {
					const questEntry = yield* getSideQuestByKey(questFlag.value).pipe(Effect.fromOption)

					const ogImage = yield* generateSideQuestImage(questEntry)
					yield* writeOgFile(outputBase, "side-quests", questEntry.id, ogImage)

					return
				}

				const quests = Option.match(mapFlag, {
					onNone: () => getSideQuests(),
					onSome: mapKey => Arr.filter(getSideQuests(), q => q.map === mapKey),
				})

				if (!(Predicate.isNotNullish(quests.length) && Predicate.isTruthy(quests.length))) {
					return yield* OgCliError.make({
						message: Option.match(mapFlag, {
							onNone: () => "No side quests found in the catalog.",
							onSome: mapKey => `No side quests found for map ${mapKey}`,
						}),
					})
				}

				yield* Effect.forEach(
					quests,
					q =>
						Effect.gen(function* () {
							const ogImage = yield* generateSideQuestImage(q)
							yield* manifestLock.withPermits(1)(
								writeOgFile(outputBase, "side-quests", q.id, ogImage),
							)
						}),
					{ concurrency: 8 },
				)

				return
			}

			if (mapsEnabled && Option.isSome(mapFlag)) {
				return yield* OgCliError.make({
					message:
						"--maps already generates every main quest; omit --map or use --map <id> alone for one map.",
				})
			}

			if (mapsEnabled) {
				const maps = getMapsWithMainQuest()

				if (!(Predicate.isNotNullish(maps.length) && Predicate.isTruthy(maps.length))) {
					return yield* OgCliError.make({
						message: "No maps with main quests found in the catalog.",
					})
				}

				yield* Effect.forEach(
					maps,
					m =>
						Effect.gen(function* () {
							const ogImage = yield* generateMainQuestImage(m)
							yield* manifestLock.withPermits(1)(
								writeOgFile(outputBase, "main-quests", m.id, ogImage),
							)
						}),
					{ concurrency: 8 },
				)

				return
			}

			if (Option.isSome(mapFlag)) {
				const map = yield* getMapByKey(mapFlag.value).pipe(Effect.fromOption)
				const ogImage = yield* generateMainQuestImage(map)
				yield* writeOgFile(outputBase, "main-quests", map.id, ogImage)

				return
			}

			return yield* OgCliError.make({
				message:
					"Specify --maps, --map <id>, --quests [--map <id>], --quest <id>, --zombies [--map <id>], --zombie <id>, --relics [--map <id>], or --relic <id>.",
			})
		}),
)

if (import.meta.main) {
	Command.run(generateOgCommand, {
		version: "1.0.0",
	}).pipe(Effect.withLogSpan("generate_og_images"), Effect.provide(BunServicesLayer), runMain)
}
