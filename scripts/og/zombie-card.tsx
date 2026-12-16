import type { GameKey } from "@/data/games"
/** @jsxImportSource @/scripts/og/jsx */
import {
	Array as Arr,
	Effect,
	FileSystem,
	Match,
	Option,
	Path,
	Predicate,
	String as Str,
} from "effect"
import { getAmmoModByKey, type AmmoMod, type AmmoModKey } from "@/data/ammo-mods"
import { getMapByKey } from "@/data/maps"
import { getWeakPointByKey } from "@/data/weak-points"
import { getZombieWeaknessesByGame, type Zombie, type ZombieType } from "@/data/zombies"
import {
	BORDER,
	CARD_SURFACE,
	clampText,
	FG,
	ImageGenerationError,
	MUTED_FG,
	OG_AMMO_ICON_PX,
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

/** The dark-mode text colors of the site's type meter (`--threat-<level>-foreground`). */
const ZOMBIE_TYPE_OG_COLOR: Record<ZombieType, string> = {
	Normal: "oklch(91% 0.096 180.426)",
	Special: "oklch(94.5% 0.129 101.54)",
	Elite: "oklch(89.2% 0.058 10.001)",
	Boss: "oklch(70.4% 0.191 22.216)",
}

const resolveAmmoModForOg = (key: AmmoModKey, game: GameKey | undefined): AmmoMod | null =>
	Option.getOrNull(getAmmoModByKey(key, game)) ?? Option.getOrNull(getAmmoModByKey(key))

export const generateZombieImage = Effect.fnUntraced(
	function* (zombie: Zombie) {
		if (zombie.state.valueOrUndefined === "Coming Soon") {
			return yield* ImageGenerationError.make({ cause: new Error("Zombie is Coming Soon") })
		}

		const fs = yield* FileSystem.FileSystem
		const path = yield* Path.Path

		const debutMapKey = yield* Arr.head(zombie.maps).pipe(Effect.fromOption)
		const debutMap = yield* getMapByKey(debutMapKey).pipe(Effect.fromOption)
		const debutGameKey = yield* Arr.head(zombie.games).pipe(Effect.fromOption)

		const weakPointTitle = (key: (typeof zombie.weakPoints)[number]) =>
			getWeakPointByKey(key).pipe(
				Option.map(w => w.title),
				Option.getOrElse(() => key),
			)

		const weakLabels = Arr.map(zombie.weakPoints, weakPointTitle)
		const hasWeakPoints = zombie.weakPoints.length > 0

		const elementalWeaknesses = Arr.dedupe(
			Arr.flatMap(getZombieWeaknessesByGame(zombie), group => group.weaknesses),
		)

		const hasElemental = elementalWeaknesses.length > 0

		const elementalModsOrdered = hasElemental
			? Arr.flatMap(elementalWeaknesses, key => {
					const mod = resolveAmmoModForOg(key, debutGameKey)

					return Predicate.isNull(mod) ? [] : [mod]
				})
			: []

		const ammoPersistentImages: Array<{ data: Uint8Array; src: string }> = []

		if (hasElemental) {
			yield* Effect.forEach(
				elementalModsOrdered,
				mod =>
					Effect.gen(function* () {
						const ammoImagePath = path.join(
							process.cwd(),
							"public",
							Str.replace(/^\/+/, "")(mod.image),
						)

						const data = yield* fs.readFile(ammoImagePath)
						ammoPersistentImages.push({ data, src: mod.id })
					}),
				{ concurrency: "unbounded" },
			)
		}

		const attackLabels = Arr.map(zombie.attacks, attack => attack.title)

		const attackStr =
			Predicate.isNotNullish(attackLabels.length) && Predicate.isTruthy(attackLabels.length)
				? Arr.join(attackLabels, " · ")
				: "—"

		const attacksOnlyStat = !hasWeakPoints && !hasElemental

		const zombieImagePath = path.join(
			process.cwd(),
			"public",
			Str.replace(/^\/+/, "")(zombie.image),
		)

		const zombieImage = yield* fs.readFile(zombieImagePath)
		const siteLogo = yield* fs.readFile(path.join(process.cwd(), "public", "logo.webp"))

		const mapBackdropSrc = `${debutMap.id}-map-backdrop`

		const mapBackdropData = yield* fs.readFile(
			path.join(process.cwd(), "public", Str.replace(/^\/+/, "")(debutMap.image)),
		)

		const titleLen = zombie.title.length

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

		const debutWhere = debutMap.title

		const weakStr =
			Predicate.isNotNullish(weakLabels.length) && Predicate.isTruthy(weakLabels.length)
				? Arr.join(weakLabels, " · ")
				: "—"

		const typeMetaColor = ZOMBIE_TYPE_OG_COLOR[zombie.type]

		const attacksOgBlock = (
			<>
				<span
					tw="text-lg font-bold uppercase tracking-[0.07em] shrink-0"
					style={{
						color: MUTED_FG,
						fontFamily: OG_FONT_MONO,
					}}
				>
					Attacks
				</span>
				<span
					tw="text-lg font-semibold leading-snug break-words min-w-0"
					style={{
						color: typeMetaColor,
						fontFamily: OG_FONT_MONO,
					}}
				>
					{attackStr}
				</span>
			</>
		)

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
							background: `linear-gradient(165deg, oklch(0.145 0 0 / 0.78) 0%, oklch(0.145 0 0 / 0.82) 45%, oklch(0.145 0 0 / 0.8) 100%)`,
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
										BESTIARY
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
											color: ZOMBIE_TYPE_OG_COLOR[zombie.type],
											letterSpacing: "0.07em",
											textShadow: "0 1px 14px rgba(0, 0, 0, 0.55)",
										}}
									>
										{zombie.type}
									</span>
								</div>
							</div>
							<div
								tw="shrink-0 overflow-hidden box-border"
								style={{
									width: OG_PORTRAIT_COL.frame,
									height: 315,
									borderRadius: 28,
									backgroundColor: CARD_SURFACE,
									boxShadow: `0 16px 44px rgba(0, 0, 0, 0.45), 0 0 0 1px ${BORDER}`,
								}}
							>
								<img
									src={`${zombie.id}-portrait`}
									alt=""
									tw="h-full w-full shrink-0"
									style={{
										objectFit: "cover",
										objectPosition: "top center",
									}}
								/>
							</div>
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
								{zombie.title}
							</h1>

							<p
								tw="text-lg font-semibold uppercase tracking-[0.07em] mt-1 shrink-0 flex flex-row flex-wrap"
								style={{
									fontFamily: OG_FONT_MONO,
								}}
							>
								<span style={{ color: MUTED_FG }}>First appearance · </span>
								<span tw="font-bold" style={{ color: PRIMARY }}>
									{debutWhere}
								</span>
							</p>

							<p
								tw="text-xl font-semibold leading-snug mt-2 shrink-0"
								style={{ color: FG, opacity: 0.92, maxWidth: 720 }}
							>
								{clampText(zombie.description, 300)}
							</p>

							<div
								tw="flex flex-row shrink-0 mt-5 min-w-0 w-full items-stretch"
								style={{
									maxWidth: 720,
									paddingTop: 18,
									borderTop: `1px solid ${BORDER}`,
									gap: 0,
								}}
							>
								{attacksOnlyStat ? (
									<div tw="flex flex-col gap-1 min-w-0 w-full box-border">{attacksOgBlock}</div>
								) : (
									<>
										<div tw="flex flex-col gap-1 flex-1 min-w-0 pr-6 box-border">
											{hasWeakPoints ? (
												<>
													<span
														tw="text-lg font-bold uppercase tracking-[0.07em] shrink-0"
														style={{
															color: MUTED_FG,
															fontFamily: OG_FONT_MONO,
														}}
													>
														Weak points
													</span>
													<span
														tw="text-lg font-semibold leading-snug break-words min-w-0"
														style={{
															color: typeMetaColor,
															fontFamily: OG_FONT_MONO,
														}}
													>
														{weakStr}
													</span>
												</>
											) : (
												attacksOgBlock
											)}
										</div>
										<div
											tw="flex flex-col gap-1 flex-1 min-w-0 pl-6 box-border"
											style={{ borderLeft: `1px solid ${BORDER}` }}
										>
											{hasElemental ? (
												<>
													<span
														tw="text-lg font-bold uppercase tracking-[0.07em] shrink-0"
														style={{
															color: MUTED_FG,
															fontFamily: OG_FONT_MONO,
														}}
													>
														Elemental weaknesses
													</span>
													<div
														tw="flex flex-row flex-wrap items-center min-w-0 shrink-0"
														style={{ gap: 10 }}
													>
														{Arr.map(elementalModsOrdered, mod =>
															Predicate.isNotNullish(mod) && Predicate.isTruthy(mod) ? (
																<img
																	src={mod.id}
																	alt=""
																	tw="shrink-0 object-contain"
																	style={{
																		width: OG_AMMO_ICON_PX,
																		height: OG_AMMO_ICON_PX,
																	}}
																/>
															) : (
																<span
																	tw="text-lg font-semibold leading-snug"
																	style={{
																		color: typeMetaColor,
																		fontFamily: OG_FONT_MONO,
																	}}
																>
																	—
																</span>
															),
														)}
													</div>
												</>
											) : (
												attacksOgBlock
											)}
										</div>
									</>
								)}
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
					{ data: zombieImage, src: `${zombie.id}-portrait` },
					{ data: siteLogo, src: "site-logo" },
					{ data: mapBackdropData, src: mapBackdropSrc },
					...ammoPersistentImages,
				],
			},
		)
	},
	self => Effect.withLogSpan(self, "generateZombieImage"),
)
