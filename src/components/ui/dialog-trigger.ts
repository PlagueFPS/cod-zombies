import type { Scope } from "effect"
import type { View } from "effect/ui"
import type { Html } from "effect/ui/html"

type TriggerButton<M> = Html.Element<M, Scope.Scope, any, any, "button">

/**
 * The kit's `DialogTrigger`, for a button that stays in the page while its dialog loads later. The
 * kit's lives beside the whole `Dialog`, which would load with the page. A dialog whose `id` is
 * `popupId` knows the button by `data-dialog-trigger`: a press on it isn't a press outside, and focus
 * goes back to it on close. `onPress` may read the press, as how it was made.
 */
export const DialogTrigger = <M>(
	button: TriggerButton<M>,
	{
		open,
		popupId,
		onPress,
	}: {
		readonly open: boolean
		readonly popupId: string
		readonly onPress: View.Handler<M, Html.PointerPayload>
	},
): TriggerButton<M> =>
	button.forward(node =>
		node
			.attrs({
				type: "button",
				"aria-haspopup": "dialog",
				"aria-expanded": open ? "true" : "false",
				"aria-controls": open ? popupId : undefined,
				"data-popup-open": open ? "" : undefined,
				"data-dialog-trigger": popupId,
			})
			.on("click", onPress),
	)
