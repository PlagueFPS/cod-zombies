import { createRequire } from "node:module"
// oxlint-disable-next-line effecttsgo/node-builtin-import -- Vite reads plugins outside an Effect runtime.
import { relative } from "node:path"
import { Array as Arr, String as Str } from "effect"
import { normalizePath, type HtmlTagDescriptor, type Plugin } from "vite-plus"
import { THEME_COLOR_OVERRIDE_ID, THEME_COLORS } from "../../src/utils/constants"

/** The face `src/styles/globals.css` uses. */
const font = createRequire(import.meta.url).resolve(
	"@fontsource-variable/geist/files/geist-latin-wght-normal.woff2",
)

/** Ads load on built pages only, so `vp dev` never waits on Google or shows its ads. */
const adsense: HtmlTagDescriptor = {
	tag: "script",
	attrs: {
		defer: true,
		src: "https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-2572200153117332",
		crossorigin: "anonymous",
	},
	injectTo: "body",
}

/**
 * Fills in each `%NAME%` of `index.html` from where the app keeps it: the theme colors in
 * `src/utils/constants.ts`, and the font in its package. A build also gets the AdSense script.
 */
export const htmlMeta = (): Plugin => {
	let values: ReadonlyArray<readonly [name: string, value: string]> = []
	let tags: Array<HtmlTagDescriptor> = []

	return {
		name: "html-meta",
		configResolved({ command, root }) {
			tags = command === "build" ? [adsense] : []
			values = [
				// Vite swaps it for the built file, as it does any address in the page.
				["FONT_URL", `/${normalizePath(relative(root, font))}`],
				["THEME_COLOR_LIGHT", THEME_COLORS.light],
				["THEME_COLOR_DARK", THEME_COLORS.dark],
				["THEME_COLOR_OVERRIDE_ID", THEME_COLOR_OVERRIDE_ID],
			]
		},
		transformIndexHtml: {
			// Before Vite looks for the files the page uses.
			order: "pre",
			handler: html => ({
				html: Arr.reduce(values, html, (page, [name, value]) =>
					Str.replaceAll(`%${name}%`, value)(page),
				),
				tags,
			}),
		},
	}
}
