import { cn } from "cn"
import { Schema, Stream } from "effect"
import { Command, Subscription, UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import { Copy, X } from "lucide"
import { CopyStatus, CopyStatusIcon, copyStatusClass, CopyText } from "@/components/copy-feedback"
import { Icon } from "@/components/icons/icon"
import { Button } from "@/components/ui/button"
import { CLICKED_MAP, ClickedPoint, locationSource } from "@/map/clicked-location"

const Message = UiSchema.TaggedEnum({
	ClickedMap: { point: ClickedPoint },
	PressedCopy: {},
	ChangedStatus: { status: CopyStatus },
	Closed: {},
})

const label = {
	idle: "Copy",
	copied: "Copied",
	failed: "Couldn't copy",
} satisfies Record<CopyStatus, string>

const clicks = Subscription.make(
	"mapClicks",
	Stream.suspend(() =>
		Stream.fromEventListener<CustomEvent<ClickedPoint>>(document, CLICKED_MAP),
	).pipe(Stream.map(({ detail }) => Message.ClickedMap({ point: detail }))),
)

/** For placing new markers, in dev only: where the last click landed, to copy into a map config. */
export const ClickedLocation = Html.component({
	name: "ClickedLocation",
	props: Schema.Struct({}),
	model: Schema.Struct({ point: Schema.NullOr(ClickedPoint), status: CopyStatus }),
	message: Message,
	restore: false,
}).make({
	init: () => ({ point: null, status: "idle" as const }),
	update: {
		ClickedMap: (_, { point }) => ({ point, status: "idle" as const }),
		PressedCopy: $ =>
			$.model.point === null
				? $.model
				: $.run(
						CopyText.make({ text: locationSource($.model.point) }).pipe(
							Command.map(status => Message.ChangedStatus({ status })),
						),
					),
		ChangedStatus: ($, { status }) => $.evolve({ status }),
		Closed: $ => $.evolve({ point: null }),
	},
	subscriptions: () => [clicks],
	view: (h, { point, status }) =>
		h.div
			.class(
				cn("pointer-events-none absolute inset-x-2 bottom-16 z-20 flex justify-center md:bottom-4"),
			)
			.attr("role", "status")
			.children(
				point !== null &&
					h.div
						.class(
							cn(
								"pointer-events-auto flex items-center gap-1 rounded-lg border bg-popover p-1 pl-3 text-popover-foreground shadow-lg dark:border-input",
							),
						)
						.children(
							h.code
								.class(cn("mr-1 text-[13px] whitespace-nowrap tabular-nums select-all"))
								.children(locationSource(point)),
							Button(h, {
								variant: "ghost",
								size: "sm",
								class: cn("min-w-21 justify-start", copyStatusClass(status)),
							})
								.on("click", Message.PressedCopy())
								.children(
									CopyStatusIcon(h, { status, icon: Copy, class: cn("size-4") }),
									label[status],
								),
							Button(h, { variant: "ghost", size: "icon-sm" })
								.attr("aria-label", "Close")
								.on("click", Message.Closed())
								.children(Icon(h, X)),
						),
			),
})
