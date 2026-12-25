/** @jsxImportSource @/scripts/og/jsx */
import { Effect, FileSystem, Match, Path, String as Str } from "effect"
import { getMapByKey } from "@/data/maps"
import { type Relic, type RelicType } from "@/data/relics"
import {
	BORDER,
	clampText,
	FG,
	ImageGenerationError,
	metaColumn,
	MUTED_FG,
	OG_FONT_MONO,
	OG_IMAGE_SIZE,
	OG_LOGO_ROW_H_PX,
	OG_PORTRAIT_COL,
	OG_TYPE_OVERLAY_TOP_PX,
	ogPortraitFrameLeftPx,
	ogStylesheets,
	PRIMARY,
	renderOg,
	Z_BG,
} from "@/scripts/og/shared"
import { DATE_OPTIONS } from "@/utils/constants"
import { dateFrom } from "@/utils/system-time"
import { formatEstimatedTimeRange } from "@/utils/time-range"

/**
 * The dark-mode text colors of the site's meters: `--threat-<level>-foreground` for Grim, Sinister and Wicked.
 * Special is iridescent on the site; one hue of that gradient stands in for it here.
 */
const RELIC_TYPE_OG_COLOR: Record<RelicType, string> = {
	Grim: "oklch(91% 0.096 180.426)",
	Sinister: "oklch(94.5% 0.129 101.54)",
	Wicked: "oklch(89.2% 0.058 10.001)",
	Special: "oklch(0.8 0.17 300)",
}

const RELIC_OG_BACKDROP_OVERLAY =
	"linear-gradient(165deg, oklch(0.145 0 0 / 0.71) 0%, oklch(0.145 0 0 / 0.75) 45%, oklch(0.145 0 0 / 0.73) 100%)"

export const generateRelicImage = Effect.fnUntraced(
	function* (relic: Relic) {
		if (relic.state.valueOrUndefined === "Coming Soon") {
			return yield* ImageGenerationError.make({ cause: new Error("Relic is Coming Soon") })
		}

		const fs = yield* FileSystem.FileSystem
		const path = yield* Path.Path
		const map = yield* getMapByKey(relic.map).pipe(Effect.fromOption)
		const relicImagePath = path.join(process.cwd(), "public", Str.replace(/^\/+/, "")(relic.image))
		const relicImage = yield* fs.readFile(relicImagePath)
		const siteLogo = yield* fs.readFile(path.join(process.cwd(), "public", "logo.webp"))

		const mapBackdropSrc = `${map.id}-map-backdrop`

		const mapBackdropData = yield* fs.readFile(
			path.join(process.cwd(), "public", Str.replace(/^\/+/, "")(map.image)),
		)

		const titleLen = relic.title.length

		const titlePx = Match.value(titleLen).pipe(
			Match.when(
				length => length > 26,
				() => 40,
			),
			Match.when(
				length => length > 20,
				() => 46,
			),
			Match.when(
				length => length > 14,
				() => 52,
			),
			Match.orElse(() => 58),
		)

		const mapTitle = map.title
		const estTime = formatEstimatedTimeRange(relic.estimatedTimeMins)
		const discoveredStr = dateFrom(relic.discoveredDate).toLocaleDateString("en-US", DATE_OPTIONS)

		return yield* renderOg(
			<div
				tw="flex h-full w-full flex-col box-border overflow-hidden relative"
				style={{
					backgroundColor: Z_BG,
					fontFamily: "Geist Variable, system-ui, sans-serif",
					fontWeight: 600,
				}}
			>
				<>
					<img
						src={mapBackdropSrc}
						alt=""
						tw="absolute"
						style={{
							left: 0,
							top: 0,
							width: 1200,
							height: 630,
							objectFit: "cover",
							objectPosition: "center",
							filter: "blur(3px)",
							transform: "scale(1.02)",
							transformOrigin: "center center",
						}}
					/>
					<div
						tw="absolute"
						style={{
							left: 0,
							top: 0,
							width: 1200,
							height: 630,
							background: RELIC_OG_BACKDROP_OVERLAY,
						}}
					/>
				</>

				<div tw="relative z-10 flex flex-col flex-1 min-h-0 w-full h-full">
					<div tw="flex flex-row flex-1 min-h-0 w-full">
						<div
							tw="relative flex flex-col items-center justify-center shrink-0 h-full box-border"
							style={{
								width: OG_PORTRAIT_COL.w,
								backgroundColor: "transparent",
								paddingLeft: OG_PORTRAIT_COL.padL,
								paddingRight: OG_PORTRAIT_COL.padR,
							}}
						>
							<div
								tw="shrink-0 box-border"
								style={{
									position: "absolute",
									display: "flex",
									left: ogPortraitFrameLeftPx,
									top: OG_TYPE_OVERLAY_TOP_PX,
									minHeight: OG_LOGO_ROW_H_PX,
									alignItems: "center",
									maxWidth: OG_PORTRAIT_COL.frame,
								}}
							>
								<div tw="flex shrink-0 flex-row items-center min-w-0" style={{ gap: 10 }}>
									<span
										tw="text-lg font-semibold leading-tight"
										style={{
											color: MUTED_FG,
											letterSpacing: "0.07em",
										}}
									>
										RELICS
									</span>
									<span
										tw="shrink-0 text-lg leading-none"
										style={{ color: PRIMARY, fontWeight: 700 }}
									>
										•
									</span>
									<span
										tw="text-lg font-bold uppercase leading-tight"
										style={{
											color: RELIC_TYPE_OG_COLOR[relic.type],
											letterSpacing: "0.07em",
											textShadow: "0 1px 14px rgba(0, 0, 0, 0.55)",
										}}
									>
										{relic.type}
									</span>
								</div>
							</div>
							<img
								src={`${relic.id}-portrait`}
								alt=""
								tw="shrink-0"
								style={{
									width: OG_PORTRAIT_COL.frame,
									height: 315,
									objectFit: "contain",
									objectPosition: "center",
								}}
							/>
						</div>

						<div
							tw="flex flex-col flex-1 min-w-0 min-h-0 box-border"
							style={{ padding: "36px 44px 40px 48px" }}
						>
							<div tw="flex flex-row justify-end items-center shrink-0 mb-4 w-full min-w-0">
								<img
									src="site-logo"
									alt=""
									tw="h-11 w-auto max-w-[120px] object-contain opacity-90 shrink-0"
								/>
							</div>

							<h1
								tw="font-black uppercase leading-[0.92] tracking-tighter shrink-0"
								style={{
									color: FG,
									fontSize: titlePx,
									letterSpacing: "-0.04em",
								}}
							>
								{relic.title}
							</h1>

							<p
								tw="text-lg font-semibold uppercase tracking-[0.07em] mt-1 shrink-0 flex flex-row flex-wrap"
								style={{
									fontFamily: OG_FONT_MONO,
								}}
							>
								<span style={{ color: MUTED_FG }}>Map · </span>
								<span tw="font-bold" style={{ color: PRIMARY }}>
									{mapTitle}
								</span>
							</p>

							<p
								tw="text-xl font-semibold leading-snug mt-2 shrink-0"
								style={{ color: FG, opacity: 0.92, maxWidth: 720 }}
							>
								{clampText(relic.description, 300)}
							</p>

							<div
								tw="flex flex-row flex-wrap shrink-0 items-end gap-x-10 gap-y-4 w-full mt-4 min-w-0"
								style={{ maxWidth: 720, paddingTop: 14, borderTop: `1px solid ${BORDER}` }}
							>
								{metaColumn("Est. completion", estTime)}
								{metaColumn("Discovered", discoveredStr)}
							</div>
						</div>
					</div>
				</div>
			</div>,
			{
				format: "jpeg",
				...OG_IMAGE_SIZE,
				css: ogStylesheets,
				images: [
					{ data: relicImage, src: `${relic.id}-portrait` },
					{ data: siteLogo, src: "site-logo" },
					{ data: mapBackdropData, src: mapBackdropSrc },
				],
			},
		)
	},
	self => Effect.withLogSpan(self, "generateRelicImage"),
)
