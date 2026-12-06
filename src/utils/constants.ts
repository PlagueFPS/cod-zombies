/** Whether the current environment is development */
export const IN_DEVELOPMENT = process.env.NODE_ENV === "development"

export const SITE_TITLE = "Call of Duty: Zombies Guides"

export const SITE_DESCRIPTION =
	"Detailed Main/Side Quest and Cursed Relic step-by-step guides, Interactive Maps, a complete Bestiary, and more."

/** Status bar and browser chrome colors; each matches `--background` for its theme. */
export const THEME_COLORS = { light: "#ffffff", dark: "#0a0a0a" } as const

/**
 * A chosen light or dark theme adds this unconditional `theme-color` meta first in `<head>`, where it
 * wins over the per-scheme pair. It lives outside React so hydration never sees a changed attribute.
 */
export const THEME_COLOR_OVERRIDE_ID = "theme-color-override"

/** Canonical public origin for absolute URLs (Open Graph, sitemap, emails). */
export const SITE_ORIGIN = "https://www.codzombiesguides.com"

/**
 * List pages only change on deploy, and Workers Cache keys entries by Worker version, so the edge
 * can hold them for a year. Browsers revalidate because a deploy replaces the hashed assets.
 */
export const LIST_PAGE_CACHE_HEADERS = {
	"Cache-Control": "public, max-age=0, must-revalidate",
	"Cloudflare-CDN-Cache-Control": "public, max-age=31536000",
}

/** From address for newsletter confirmation mail and content broadcasts. */
export const NEWSLETTER_FROM_ADDRESS = "COD Zombies Guides <support@codzombiesguides.com>"

/** Default date options for the date formatting function */
export const DATE_OPTIONS: Intl.DateTimeFormatOptions = {
	year: "numeric",
	month: "long",
	day: "numeric",
}

/** Limit for the amount of preview cards shown per section on the home page */
export const HOME_PREVIEW_LIMIT = 3

/** All possible main quest difficulties in ascending sort order. */
export const MAIN_QUEST_DIFFICULTIES = ["Easy", "Medium", "Hard", "Very Hard"] as const

/** Relic types in ascending sort order. */
export const RELIC_TYPES = ["Grim", "Sinister", "Wicked", "Special"] as const
