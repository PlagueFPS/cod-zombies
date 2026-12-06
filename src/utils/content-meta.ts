import { pipe, String as Str, Predicate } from "effect"
import { files } from "@/data/last-modified.json" with { type: "json" }
import { DATE_OPTIONS } from "@/utils/constants"
import { formatRelativeTimeAgo } from "@/utils/last-updated-format"
import { nowDate, nowMillis } from "@/utils/system-time"

/**
 * Server-rendered relative time. `LastUpdatedDisplay` starts from it, so the HTML already holds
 * text of the same shape the client shows and the line keeps its width when the client
 * recomputes it for the visitor's locale and clock.
 */
const withRelative = (lastModified: number, lastModifiedFormatted: string) => ({
	lastModified,
	lastModifiedFormatted,
	lastModifiedRelative: formatRelativeTimeAgo(
		lastModified,
		nowMillis(),
		"en-US",
		Str.trim(lastModifiedFormatted),
	),
})

/** Gets the last updated date of a content file from the generated manifest. */
export function getLastModified(filePath: string) {
	const posixPath = Str.replace(/\\/g, "/")(filePath)
	const lastModifiedKey = `${pipe(posixPath, Str.replace(/^.*?\/content\//, ""), Str.replace(/^content\//, ""))}.mdx`
	// SAFETY: the generated manifest is a filename-to-metadata dictionary; missing keys are handled below.
	const fileData = files[lastModifiedKey as keyof typeof files]

	if (!(Predicate.isNotNullish(fileData) && Predicate.isTruthy(fileData))) {
		console.warn(`Missing last-modified data for file ${filePath}`)

		return withRelative(nowMillis(), nowDate().toLocaleDateString(undefined, DATE_OPTIONS))
	}

	return withRelative(fileData.lastModified, fileData.lastModifiedFormatted)
}
