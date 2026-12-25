/** @jsxImportSource @/scripts/og/jsx */
import type { Node } from "@/scripts/og/jsx/jsx-runtime"
import { Effect, FileSystem, Match, Option, Path, Predicate, String as Str } from "effect"
import { getGameByKey } from "@/data/games"
import { getMapByKey, type MainQuestDifficulty, type MapEntry } from "@/data/maps"
import { type SideQuest } from "@/data/side-quests"
import { compileGuide } from "@/guides/compile"
import {
	BreadcrumbBullet,
	clampText,
	FG,
	formatMapReleaseDay,
	ImageGenerationError,
	metaColumn,
	OG_IMAGE_SIZE,
	ogStylesheets,
	PRIMARY,
	renderOg,
	TITLE_BLURB_SEPARATOR_GRADIENT,
} from "@/scripts/og/shared"
import { formatEstimatedTimeRange } from "@/utils/time-range"

/** The dark-mode text colors of the site's difficulty meter (`--threat-<level>-foreground`). */
const difficultyCrumbColor = Match.type<MainQuestDifficulty>().pipe(
	Match.literalsExhaustive({
		Easy: () => "oklch(91% 0.096 180.426)",
		Medium: () => "oklch(94.5% 0.129 101.54)",
		Hard: () => "oklch(89.2% 0.058 10.001)",
		"Very Hard": () => "oklch(70.4% 0.191 22.216)",
	}),
)

interface OgQuestImageProps {
	sectionLabel: "MAIN QUESTS" | "SIDE QUESTS"
	mapId: string
	gameTitle: string
	thirdCrumb: Node
	blurb: string
	displayTitle: string
	titlePx: number
	titleTracking: string
	footerMeta: Node
}

function OgQuestImage({
	sectionLabel,
	mapId,
	gameTitle,
	thirdCrumb,
	blurb,
	displayTitle,
	titlePx,
	titleTracking,
	footerMeta,
}: OgQuestImageProps) {
	return (
		<div tw="flex h-full w-full relative overflow-hidden">
			<img
				src={`${mapId}-image`}
				alt=""
				tw="absolute inset-0 w-full h-full object-cover"
				style={{ transform: "scale(1.05)" }}
			/>

			<div
				tw="absolute inset-0 w-full h-full"
				style={{
					background:
						"linear-gradient(180deg, rgba(9,9,11,0.58) 0%, rgba(9,9,11,0.22) 40%, rgba(9,9,11,0.08) 55%, rgba(9,9,11,0.72) 100%)",
				}}
			/>
			<div
				tw="absolute inset-0 w-full h-full"
				style={{
					background:
						"linear-gradient(90deg, rgba(9,9,11,0.94) 0%, rgba(9,9,11,0.52) 42%, rgba(9,9,11,0.18) 70%, rgba(12,10,8,0.45) 100%)",
				}}
			/>

			<div tw="flex flex-col h-full w-full relative z-10 pb-20 pl-14 pr-14 pt-14">
				<div tw="flex w-full shrink-0 flex-row items-center justify-between gap-6">
					<div tw="min-w-0 flex-1 flex flex-row items-center">
						<div tw="flex flex-row items-center flex-wrap gap-x-1 gap-y-1">
							<span
								tw="text-lg font-semibold leading-[15px]"
								style={{
									color: "rgba(250,250,250,0.96)",
									letterSpacing: "0.07em",
								}}
							>
								{sectionLabel}
							</span>
							<BreadcrumbBullet />
							<span
								tw="text-lg font-bold uppercase leading-[15px]"
								style={{
									color: "rgba(244,244,245,0.97)",
									letterSpacing: "0.07em",
									textShadow: "0 1px 14px rgba(0,0,0,0.55)",
								}}
							>
								{gameTitle}
							</span>
							<BreadcrumbBullet />
							{thirdCrumb}
						</div>
					</div>
					<div tw="flex shrink-0 flex-row items-center">
						<div
							tw="flex h-16 w-16 shrink-0 items-center justify-center rounded-full p-2"
							style={{
								background: "rgba(12, 12, 14, 0.76)",
								border: "1px solid rgba(255,255,255,0.1)",
								boxShadow: "0 1px 0 rgba(255,255,255,0.05) inset, 0 8px 24px rgba(0,0,0,0.35)",
							}}
						>
							<img src="site-logo" alt="" tw="h-9 w-auto max-h-9 max-w-[36px] object-contain" />
						</div>
					</div>
				</div>

				<div tw="flex flex-1 flex-col justify-center min-h-0 w-full">
					<div tw="flex flex-col max-w-[780px] gap-3">
						<h1
							tw="text-white font-black leading-[1.05] max-w-[800px]"
							style={{
								fontSize: titlePx,
								letterSpacing: titleTracking,
								textShadow: "0 2px 32px rgba(0,0,0,0.5), 0 0 1px rgba(255,255,255,0.12)",
							}}
						>
							{displayTitle}
						</h1>

						<div tw="max-w-[640px] h-px" style={{ background: TITLE_BLURB_SEPARATOR_GRADIENT }} />

						<p
							tw="text-[21px] leading-[1.45] max-w-[680px] -mt-1.5 font-semibold"
							style={{ color: FG }}
						>
							{blurb}
						</p>
					</div>
				</div>

				<div tw="flex shrink-0 flex-row flex-wrap items-end gap-x-10 gap-y-4 w-full mt-6 pt-2">
					{footerMeta}
				</div>
			</div>
		</div>
	)
}

export const generateMainQuestImage = Effect.fnUntraced(
	function* (map: MapEntry) {
		if (map.state.valueOrUndefined === "Coming Soon") {
			return yield* ImageGenerationError.make({ cause: new Error("Map is Coming Soon") })
		}

		const fs = yield* FileSystem.FileSystem
		const path = yield* Path.Path
		const mainQuestPath = yield* map.mainQuest.pipe(Effect.fromOption)
		const contentPath = path.join(process.cwd(), "src", `${mainQuestPath}.md`)
		const fileContent = yield* fs.readFileString(contentPath)

		const mapImage = yield* fs.readFile(path.join(process.cwd(), "public", map.image))
		const siteLogo = yield* fs.readFile(path.join(process.cwd(), "public", "/logo.webp"))

		const timeToRead = compileGuide(fileContent, contentPath).minutesToRead

		const estTime = map.estimatedTimeMins.pipe(
			Option.map(r => formatEstimatedTimeRange(r)),
			Option.getOrThrow,
		)

		const game = yield* getGameByKey(map.game).pipe(Effect.fromOption)
		const difficulty = yield* map.difficulty.pipe(Effect.fromOption)
		const dateStr = formatMapReleaseDay(map.releaseDate)
		const blurb = clampText(map.description, 200)
		const displayTitle = Str.toLocaleUpperCase("en-US")(map.title)
		const titleLen = displayTitle.length

		const titlePx = Match.value(titleLen).pipe(
			Match.when(
				length => length > 24,
				() => 48,
			),
			Match.when(
				length => length > 18,
				() => 54,
			),
			Match.when(
				length => length > 14,
				() => 62,
			),
			Match.orElse(() => 70),
		)

		const titleTracking = titleLen > 22 ? "-0.01em" : "0.002em"

		const thirdCrumb = (
			<span
				tw="text-lg font-bold uppercase leading-[15px]"
				style={{
					color: difficultyCrumbColor(difficulty),
					letterSpacing: "0.07em",
					textShadow: "0 1px 14px rgba(0,0,0,0.55)",
				}}
			>
				{difficulty}
			</span>
		)

		const footerMeta = (
			<>
				{Predicate.isNotNullish(estTime) && Predicate.isTruthy(estTime)
					? metaColumn("Est. run", estTime)
					: null}
				{metaColumn("Guide read", `${timeToRead} min`)}
				{metaColumn("Map drop", dateStr)}
			</>
		)

		return yield* renderOg(
			<OgQuestImage
				sectionLabel="MAIN QUESTS"
				mapId={map.id}
				gameTitle={game.title}
				thirdCrumb={thirdCrumb}
				blurb={blurb}
				displayTitle={displayTitle}
				titlePx={titlePx}
				titleTracking={titleTracking}
				footerMeta={footerMeta}
			/>,
			{
				format: "jpeg",
				...OG_IMAGE_SIZE,
				css: ogStylesheets,
				images: [
					{ data: mapImage, src: `${map.id}-image` },
					{ data: siteLogo, src: "site-logo" },
				],
			},
		)
	},
	self => Effect.withLogSpan(self, "generateMainQuestImage"),
)

export const generateSideQuestImage = Effect.fnUntraced(
	function* (sideQuest: SideQuest) {
		if (sideQuest.state.valueOrUndefined === "Coming Soon") {
			return yield* ImageGenerationError.make({ cause: new Error("Side Quest is Coming Soon") })
		}

		const fs = yield* FileSystem.FileSystem
		const path = yield* Path.Path
		const contentPath = path.join(process.cwd(), "src", `${sideQuest.content}.md`)
		const fileContent = yield* fs.readFileString(contentPath)
		const map = yield* getMapByKey(sideQuest.map).pipe(Effect.fromOption)
		const game = yield* getGameByKey(map.game).pipe(Effect.fromOption)
		const mapImage = yield* fs.readFile(path.join(process.cwd(), "public", map.image))
		const siteLogo = yield* fs.readFile(path.join(process.cwd(), "public", "/logo.webp"))

		const timeToRead = compileGuide(fileContent, contentPath).minutesToRead
		const dateStr = formatMapReleaseDay(map.releaseDate)
		const blurb = clampText(sideQuest.description, 200)
		const displayTitle = Str.toLocaleUpperCase("en-US")(sideQuest.title)
		const titleLen = displayTitle.length

		const titlePx = Match.value(titleLen).pipe(
			Match.when(
				length => length > 24,
				() => 48,
			),
			Match.when(
				length => length > 18,
				() => 54,
			),
			Match.when(
				length => length > 14,
				() => 62,
			),
			Match.orElse(() => 70),
		)

		const titleTracking = titleLen > 22 ? "-0.01em" : "0.002em"

		const thirdCrumb = (
			<span
				tw="text-lg font-bold uppercase leading-[15px]"
				style={{
					color: PRIMARY,
					letterSpacing: "0.07em",
					textShadow: "0 1px 14px rgba(0,0,0,0.55)",
				}}
			>
				{map.title}
			</span>
		)

		const footerMeta = (
			<>
				{metaColumn("Guide read", `${timeToRead} min`)}
				{metaColumn("Map drop", dateStr)}
			</>
		)

		return yield* renderOg(
			<OgQuestImage
				sectionLabel="SIDE QUESTS"
				mapId={map.id}
				gameTitle={game.title}
				thirdCrumb={thirdCrumb}
				blurb={blurb}
				displayTitle={displayTitle}
				titlePx={titlePx}
				titleTracking={titleTracking}
				footerMeta={footerMeta}
			/>,
			{
				format: "jpeg",
				...OG_IMAGE_SIZE,
				css: ogStylesheets,
				images: [
					{ data: mapImage, src: `${map.id}-image` },
					{ data: siteLogo, src: "site-logo" },
				],
			},
		)
	},
	self => Effect.withLogSpan(self, "generateSideQuestImage"),
)
