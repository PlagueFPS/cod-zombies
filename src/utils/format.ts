import { Array as Arr, Option, pipe, Predicate, String as Str } from "effect"

/** Returns true if the href is an internal link (starts with "/") or a fragment link (starts with "#"). */
export function isInternalHref(href: string): boolean {
	return Str.startsWith("/")(href) || Str.startsWith("#")(href)
}

/**
 * Capitalizes the first letter of each word in a string, replacing hyphens and underscores with spaces.
 * @param text - The input string to be capitalized.
 * @example
 * capitalize("hello-world") // "Hello World"
 * capitalize("hello_world") // "Hello World"
 * capitalize("tom-and-jerry") // "Tom & Jerry"
 */
export const capitalize = (text: string) =>
	pipe(
		text,
		Str.replace(/[-_]/g, " "),
		Str.replace(/\band\b/g, "&"),
		Str.split(" "),
		Arr.map(
			word =>
				pipe(
					word,
					Str.charAt(0),
					Option.getOrElse(() => ""),
					Str.toUpperCase,
				) + Str.slice(1)(word),
		),
		Arr.join(" "),
	)

/**
 * Converts a string to a URL-friendly slug, replacing spaces, slashes, and commas with hyphens, and '&' with 'and'.
 * @param text - The input string to be slugified.
 * @example
 * slugify("Hello World") // "hello-world"
 * slugify("Tom & Jerry") // "tom-and-jerry"
 */
export const slugify = (text: string) =>
	pipe(
		text,
		Str.toLowerCase,
		Str.trim,
		Str.replace(/&/g, "and"),
		Str.replace(/[^\w\s-]/g, ""),
		Str.replace(/[\s_]+/g, "-"),
		Str.replace(/--+/g, "-"),
		Str.replace(/^-+|-+$/g, ""),
	)

/**
 * Extracts the YouTube video ID from a given URL.
 * @param url - The YouTube video URL.
 * @returns The extracted video ID, or null if not found.
 * @example
 * getYouTubeVideoId("https://youtu.be/dQw4w9WgXcQ") // "dQw4w9WgXcQ"
 * getYouTubeVideoId("https://youtube.com/shorts/dQw4w9WgXcQ") // "dQw4w9WgXcQ"
 */
export const getYouTubeVideoId = (url: string) => {
	const regex =
		/(?:https?:\/\/)?(?:www\.)?(?:youtube\.com\/(?:[^/\n\s]+\/\S+\/|(?:v|e(?:mbed)?|shorts)\/|\S*?[?&]v=)|youtu\.be\/)([a-zA-Z0-9_-]{11})/

	const match = Option.getOrNull(Str.match(regex)(url))

	return Predicate.isNotNullish(match) && Predicate.isTruthy(match) ? match[1] : null
}

/**
 * Extracts a positive start offset in seconds from a YouTube URL ("t=20", "start=107", "t=1m30s").
 */
export const getYouTubeStartSeconds = (url: string): number | null => {
	const param = Option.getOrNull(Str.match(/[?&](?:t|start)=([0-9hms]+)/i)(url))?.[1]

	if (param === undefined) return null

	if (/^\d+$/.test(param)) {
		const seconds = Number.parseInt(param, 10)

		return seconds > 0 ? seconds : null
	}

	const hms = Option.getOrNull(Str.match(/^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s)?$/i)(param))

	if (hms === null) return null

	const hours = hms[1] !== undefined ? Number.parseInt(hms[1], 10) : 0
	const minutes = hms[2] !== undefined ? Number.parseInt(hms[2], 10) : 0
	const seconds = hms[3] !== undefined ? Number.parseInt(hms[3], 10) : 0
	const total = hours * 3600 + minutes * 60 + seconds

	return total > 0 ? total : null
}

/**
 * Transforms a string to PascalCase.
 * @param s - The string to transform.
 * @returns The transformed string.
 * @example
 * toPascalCase("hello world") // "HelloWorld"
 * toPascalCase("hello_world") // "HelloWorld"
 * toPascalCase("hello-world") // "HelloWorld"
 * toPascalCase("HELLO_WORLD") // "HelloWorld"
 */
export const toPascalCase = (s: string) =>
	pipe(
		s,
		Str.toLowerCase,
		Str.split(/[^0-9a-zA-Z]+/),
		Arr.flatMap(part =>
			part.length > 0 ? [pipe(part, Str.slice(0, 1), Str.toUpperCase) + Str.slice(1)(part)] : [],
		),
		Arr.join(""),
	)
