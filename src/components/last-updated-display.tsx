import { String as Str } from "effect"
import { useEffect, useState } from "react"
import { InfoTooltip } from "@/components/info-tooltip"
import { formatRelativeTimeAgo, MS_HOUR } from "@/utils/last-updated-format"
import { dateFrom, nowMillis } from "@/utils/system-time"

export interface LastUpdatedDisplayProps {
	/** Last modified epoch ms timestamp from `getLastModified`. */
	lastModified: number
	/** Preformatted calendar date from `getLastModified` (tooltip / title). */
	lastModifiedFormatted: string
	/** Relative time from the server; shown until the client recomputes it, so the text keeps its width. */
	lastModifiedRelative: string
	/** Visible prefix before the relative time (default "Updated"). */
	label?: string
	className?: string
}

export function LastUpdatedDisplay({
	lastModified,
	lastModifiedFormatted,
	lastModifiedRelative,
	label = "Updated",
	className,
}: LastUpdatedDisplayProps) {
	const [relative, setRelative] = useState(lastModifiedRelative)

	const absoluteDate = Str.trim(lastModifiedFormatted)
	const iso = dateFrom(lastModified).toISOString()

	useEffect(() => {
		const locale = navigator.language

		const tick = () => {
			setRelative(formatRelativeTimeAgo(lastModified, nowMillis(), locale, absoluteDate))
		}

		tick()

		const ageMs = nowMillis() - lastModified

		if (ageMs < 0 || ageMs >= MS_HOUR) {
			return
		}

		const stopAt = lastModified + MS_HOUR

		const id = window.setInterval(() => {
			tick()

			if (nowMillis() >= stopAt) {
				window.clearInterval(id)
			}
		}, 60_000)

		return () => window.clearInterval(id)
	}, [lastModified, absoluteDate])

	return (
		<InfoTooltip label="Last updated" content={absoluteDate} className={className}>
			<span className="flex items-center justify-center gap-1 whitespace-nowrap">
				{label}:
				<time dateTime={iso} className="tabular-nums">
					{relative}
				</time>
			</span>
		</InfoTooltip>
	)
}
