/**
 * Light-theme brand colors from `src/globals.css`, converted to sRGB because
 * email clients do not support oklch. Primary buttons use orange-700 so white
 * label text clears WCAG AA. Accent text uses orange-800 for the same reason.
 * Canvas is the site's muted surface; ink is the site foreground.
 */
export const emailColors = {
	canvas: "rgb(245,245,245)",
	card: "rgb(255,255,255)",
	ink: "rgb(10,10,10)",
	body: "rgb(38,38,38)",
	muted: "rgb(64,64,64)",
	line: "rgb(229,229,229)",
	primary: "rgb(202,53,0)",
	accent: "rgb(159,45,0)",
	highlight: "rgb(255,247,237)",
} as const

export const emailFontFamily = "Geist,Helvetica Neue,Helvetica,Arial,sans-serif"
