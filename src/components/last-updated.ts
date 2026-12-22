import { cn } from "cn"
import { Clock, Schema, Stream } from "effect"
import { Subscription, UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import { InfoTooltip } from "@/components/info-tooltip"
import { DATE_OPTIONS } from "@/utils/constants"
import { formatRelativeTimeAgo } from "@/utils/last-updated-format"
import { dateFrom, nowMillis } from "@/utils/system-time"

const Message = UiSchema.TaggedEnum({ Ticked: { now: Schema.Finite, locale: Schema.String } })

/** Reads the reader's own clock and language as the page opens, and the clock again every minute. */
const everyMinute = Subscription.make(
	"everyMinute",
	Stream.tick("1 minute").pipe(
		Stream.mapEffect(() => Clock.currentTimeMillis),
		Stream.map(now => Message.Ticked({ now, locale: navigator.language })),
	),
)

/** How long ago the page changed, with the date in its tip. */
export const LastUpdated = Html.component({
	name: "LastUpdated",
	props: Schema.Struct({
		/** Epoch milliseconds. */
		lastModified: Schema.Finite,
	}),
	// The server's clock and English come first, so the line has text to keep its width.
	model: Schema.Struct({ now: Schema.Finite, locale: Schema.String }),
	message: Message,
	restore: false,
}).make({
	init: () => ({ now: nowMillis(), locale: "en-US" }),
	update: ($, { now, locale }) => $.set({ now, locale }),
	subscriptions: () => [everyMinute],
	view: (h, { now, locale }) => {
		const { lastModified } = h.props
		const date = dateFrom(lastModified)
		const day = date.toLocaleDateString("en-US", DATE_OPTIONS)

		return InfoTooltip(h, {
			label: "Last updated",
			content: day,
			trigger: h.span
				.class(cn("flex items-center justify-center gap-1 whitespace-nowrap"))
				.children(
					"Updated:",
					h.time
						.class(cn("tabular-nums"))
						.attr("datetime", date.toISOString())
						.children(formatRelativeTimeAgo(lastModified, now, locale, day)),
				),
		})
	},
})
