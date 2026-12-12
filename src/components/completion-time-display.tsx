import type { TimeRange } from "@/types/data"
import { Predicate } from "effect"
import { Hourglass } from "lucide-react"
import { InfoTooltip } from "@/components/info-tooltip"
import { formatEstimatedTimeRange } from "@/utils/shared-functions"

interface EstCompletionTimeProps {
	timeRange: TimeRange
}

export function CompletionTimeDisplay({ timeRange }: EstCompletionTimeProps) {
	if (Predicate.isNotNullish(timeRange.reason) && Predicate.isTruthy(timeRange.reason)) {
		return (
			<InfoTooltip label="Completion time" content={timeRange.reason}>
				<Hourglass className="size-4 shrink-0" aria-hidden />
				<span>Est. completion: {formatEstimatedTimeRange(timeRange)}</span>
			</InfoTooltip>
		)
	}

	return (
		<div className="flex items-center gap-1 text-sm text-muted-foreground">
			<Hourglass className="size-4 shrink-0" aria-hidden />
			<span>Est. completion: {formatEstimatedTimeRange(timeRange)}</span>
		</div>
	)
}
