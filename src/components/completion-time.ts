import type { TimeRange } from "@/types/data"
import type { Html } from "effect/ui/html"
import { Hourglass } from "lucide"
import { Icon } from "@/components/icon"
import { InfoTooltip } from "@/components/info-tooltip"
import { formatEstimatedTimeRange } from "@/utils/shared-functions"

/** How long a quest or relic takes. When the range needs explaining, a tip does. */
export const CompletionTime = <M>(h: Html.H<M>, time: TimeRange) => {
	const content = [
		Icon(h, Hourglass, "size-4 shrink-0"),
		h.span.children(`Est. completion: ${formatEstimatedTimeRange(time)}`),
	]

	return time.reason === undefined
		? h.div
				.class("flex items-center gap-1 text-left text-sm text-muted-foreground")
				.children(content)
		: InfoTooltip(h, { label: "Completion time", content: time.reason, trigger: content })
}
