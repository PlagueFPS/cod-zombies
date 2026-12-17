/** @jsxImportSource @/scripts/og/jsx */
import { readFile } from "node:fs/promises"
import { join } from "node:path"
import { Renderer } from "@takumi-rs/core"
import { Effect, Option, pipe, Schema, String as Str } from "effect"
import { render } from "takumi-js"
import { DATE_OPTIONS } from "@/utils/constants"
import { dateFrom } from "@/utils/system-time"
import stylesheet from "@/styles/globals.css" with { type: "file" }
import geistMonoCss from "@fontsource-variable/geist-mono/wght.css" with { type: "file" }

/** The site doesn't load Geist Mono, so the renders bring it. */
export const ogStylesheets = [stylesheet, geistMonoCss]

export class ImageGenerationError extends Schema.TaggedError<
	ImageGenerationError,
	{ readonly brand: unique symbol }
>()("ImageGenerationError", {
	cause: Schema.Defect(),
}) {}

export class OgCliError extends Schema.TaggedError<OgCliError, { readonly brand: unique symbol }>()(
	"OgCliError",
	{
		message: Schema.String,
	},
) {}

export const OG_IMAGE_SIZE = { width: 1200, height: 630 } as const

/** `.dark --primary` in `styles/globals.css` */
export const PRIMARY = "oklch(0.705 0.213 47.604)"

export const FG = "oklch(0.955 0 0)"

/** `.dark --muted-foreground` in `styles/globals.css` */
export const MUTED_FG = "oklch(0.708 0 0)"

export const CARD_SURFACE = "oklch(0.205 0 0)"

export const BORDER = "oklch(1 0 0 / 10%)"

export const Z_BG = "oklch(0.145 0 0)"

export const OG_FONT_MONO = "Geist Mono Variable, ui-monospace, monospace"

export const TITLE_BLURB_SEPARATOR_GRADIENT = `linear-gradient(90deg, ${PRIMARY} 0%, rgba(255,255,255,0.12) 55%, transparent 100%)`

export const OG_PORTRAIT_COL = { w: 380, padL: 40, padR: 28, frame: 300 } as const

export const OG_TYPE_OVERLAY_TOP_PX = 36

export const OG_LOGO_ROW_H_PX = 44

export const ogPortraitFrameLeftPx =
	OG_PORTRAIT_COL.padL +
	(OG_PORTRAIT_COL.w - OG_PORTRAIT_COL.padL - OG_PORTRAIT_COL.padR - OG_PORTRAIT_COL.frame) / 2

export const OG_AMMO_ICON_PX = 52

/** Formats an ISO `YYYY-MM-DD` day as a long en-US date. */
export function formatMapReleaseDay(isoDateOnly: string): string {
	return new Intl.DateTimeFormat("en-US", { ...DATE_OPTIONS, timeZone: "UTC" }).format(
		dateFrom(`${isoDateOnly}T00:00:00Z`),
	)
}

export const clampText = (text: string, maxChars: number) => {
	const t = pipe(text, Str.trim, Str.replace(/\s+/g, " "))

	if (t.length <= maxChars) {
		return t
	}

	const sliceText = Str.slice(0, maxChars)(t)
	const i = Option.getOrElse(Str.lastIndexOf(" ")(sliceText), () => -1)

	return `${Str.trimEnd(i > maxChars * 0.5 ? Str.slice(0, i)(sliceText) : sliceText)}…`
}

export const metaColumn = (label: string, value: string) => (
	<div tw="flex flex-col gap-1 pr-2">
		<span tw="text-lg font-bold uppercase tracking-[0.07em]" style={{ color: MUTED_FG }}>
			{label}
		</span>
		<span tw="text-xl text-white leading-none font-semibold">{value}</span>
	</div>
)

/** Breadcrumb separator; fixed box + flex centers the glyph with 15px labels. */
export const BreadcrumbBullet = () => (
	<span
		tw="flex shrink-0 items-center justify-center"
		style={{
			color: PRIMARY,
			width: 20,
			height: 15,
			fontSize: 13,
			lineHeight: "15px",
			fontWeight: 700,
		}}
	>
		•
	</span>
)

/** Takumi's built-in Geist covers Latin only. Without the Latin Extended face, the "Ō" in Kowakujō draws as an O with a loose macron. */
let ogRenderer: Promise<Renderer> | undefined

const getOgRenderer = () =>
	(ogRenderer ??= (async () => {
		const renderer = new Renderer()

		await renderer.registerFont(
			await readFile(
				join(
					process.cwd(),
					"node_modules/@fontsource-variable/geist/files/geist-latin-ext-wght-normal.woff2",
				),
			),
		)

		return renderer
	})())

export const renderOg = (
	element: Parameters<typeof render>[0],
	options: NonNullable<Parameters<typeof render>[1]>,
) =>
	Effect.tryPromise({
		try: async () => render(element, { ...options, renderer: await getOgRenderer() }),
		catch: cause => ImageGenerationError.make({ cause }),
	}).pipe(Effect.map(data => new Uint8Array(data)))
