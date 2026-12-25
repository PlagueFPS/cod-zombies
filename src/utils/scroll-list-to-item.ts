import { Effect, Predicate } from "effect"
import { HtmlSubscription } from "effect/ui/html"
import { REDUCED_MOTION } from "@/utils/constants"

/**
 * Centers `item` in the nearest box around it that actually scrolls, looking no further
 * out than `boundary`, so only the list moves, never the page. With `onlyIfHidden`, a
 * fully visible item is left where it is.
 */
export const scrollListToItem = Effect.fnUntraced(function* (
	item: HTMLElement,
	boundary: HTMLElement | null,
	{ onlyIfHidden = false, smooth = false }: { onlyIfHidden?: boolean; smooth?: boolean } = {},
) {
	const media = yield* HtmlSubscription.MediaQueries
	let scroller: HTMLElement | null = item.parentElement

	while (
		Predicate.isNotNullish(scroller) &&
		scroller !== boundary &&
		scroller.scrollHeight <= scroller.clientHeight
	) {
		scroller = scroller.parentElement
	}

	if (Predicate.isNullish(scroller) || scroller === boundary) return

	const itemBox = item.getBoundingClientRect()
	const box = scroller.getBoundingClientRect()

	if (onlyIfHidden && itemBox.top >= box.top && itemBox.bottom <= box.bottom) return

	scroller.scrollTo({
		top: scroller.scrollTop + itemBox.top - box.top - box.height / 2 + itemBox.height / 2,
		behavior: smooth && media.matches(REDUCED_MOTION) !== true ? "smooth" : "auto",
	})
})
