import { Array as Arr, Effect, FileSystem, Option, Path, Predicate, Record as Rec } from "effect"
import {
	decodeOpengraphManifest,
	encodeOpengraphManifest,
	OpengraphManifest,
	type OpengraphKind,
} from "@/utils/manifest-schemas"

const OPENGRAPH_KINDS = [
	"main-quests",
	"side-quests",
	"zombies",
	"relics",
] as const satisfies readonly OpengraphKind[]

/** When set (e.g. in tests), overrides the manifest path so CLI runs do not mutate repo `data/`. */
const manifestPathFromEnv = () => {
	const path = process.env.OG_TEST_MANIFEST_PATH

	return Predicate.isNotNullish(path?.length) && Predicate.isTruthy(path?.length) ? path : undefined
}

/** Merges a new version entry, drops manifest keys with no matching image under `outputBase`, writes JSON. */
const updateManifest = Effect.fnUntraced(function* (
	outputBase: string,
	manifestPath: string,
	manifest: OpengraphManifest,
	contentDir: OpengraphKind,
	fileBaseName: string,
	version: number,
) {
	const fs = yield* FileSystem.FileSystem
	const path = yield* Path.Path

	const merged: Record<OpengraphKind, Record<string, number>> = {
		"main-quests": { ...manifest["main-quests"] },
		"side-quests": { ...manifest["side-quests"] },
		zombies: { ...manifest.zombies },
		relics: { ...manifest.relics },
	}

	merged[contentDir] = { ...merged[contentDir], [fileBaseName]: version }

	const pruned: Record<OpengraphKind, Record<string, number>> = {
		"main-quests": {},
		"side-quests": {},
		zombies: {},
		relics: {},
	}

	const removedManifestKeys: Array<{ kind: OpengraphKind; slug: string }> = []

	for (const kind of OPENGRAPH_KINDS) {
		for (const [slug, fileVersion] of Rec.toEntries(merged[kind])) {
			const ogPath = path.join(outputBase, kind, `opengraph-${slug}-v${fileVersion}.jpg`)

			if (yield* fs.exists(ogPath)) {
				pruned[kind][slug] = fileVersion
			} else {
				removedManifestKeys.push({ kind, slug })
			}
		}
	}

	if (removedManifestKeys.length > 0) {
		const listed = Arr.join(
			Arr.map(removedManifestKeys, ({ kind, slug }) => `${kind}/${slug}`),
			", ",
		)

		yield* Effect.log(
			`Removed orphaned opengraph manifest keys (image file missing under output directory): ${listed}`,
		)
	}

	const updatedManifest = OpengraphManifest.make(pruned, { disableChecks: true })
	const manifestJson = yield* encodeOpengraphManifest(updatedManifest)
	yield* fs.writeFileString(manifestPath, manifestJson)
})

export const writeOgFile = Effect.fnUntraced(function* (
	outputBase: string,
	contentDir: OpengraphKind,
	fileBaseName: string,
	bytes: Uint8Array,
	options?: { manifestPath?: string },
) {
	const fs = yield* FileSystem.FileSystem
	const path = yield* Path.Path
	const dir = path.join(outputBase, contentDir)

	const manifestPath =
		options?.manifestPath ??
		manifestPathFromEnv() ??
		path.join(process.cwd(), "src/data", "opengraph-manifest.json")

	const manifest = yield* fs
		.readFileString(manifestPath)
		.pipe(Effect.flatMap(decodeOpengraphManifest))

	const version = Option.match(Option.fromUndefinedOr(manifest[contentDir][fileBaseName]), {
		onNone: () => 1,
		onSome: previousVersion => previousVersion + 1,
	})

	const oldPath = path.join(dir, `opengraph-${fileBaseName}-v${version - 1}.jpg`)
	const outPath = path.join(dir, `opengraph-${fileBaseName}-v${version}.jpg`)

	yield* fs.makeDirectory(dir, { recursive: true })
	yield* fs.writeFile(outPath, bytes).pipe(Effect.tap(() => Effect.log(`Wrote ${outPath}`)))
	yield* updateManifest(outputBase, manifestPath, manifest, contentDir, fileBaseName, version)

	yield* Effect.filterOrElse(
		fs.exists(oldPath),
		exists => !exists,
		() => fs.remove(oldPath),
	)
})
