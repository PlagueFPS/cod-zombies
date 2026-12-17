import type { Drawn } from "@/types/ui"
import type { View } from "effect/ui"
import type { Html } from "effect/ui/html"
import { cn } from "cn"
import { Array as Arr } from "effect"
import { ToastProvider } from "effect/ui/kit"
import { CircleCheck, OctagonX, X } from "lucide"
import { Icon } from "@/components/icons/icon"
import { SUBSCRIBE_TOAST } from "@/forms/form-toast"

const tones = cn(
	"data-[type=error]:border-toast-error-border data-[type=error]:bg-toast-error data-[type=error]:text-toast-error-foreground data-[type=success]:border-toast-success-border data-[type=success]:bg-toast-success data-[type=success]:text-toast-success-foreground",
)

/**
 * Draws a page whose components can send toasts. `page` places them: they stack in the bottom right
 * corner, and the newsletter's in the middle, under the form that sent it.
 */
export const ToastLayer = <M, R>(h: Html.H<M>, page: (toasts: Drawn<M>) => View.Content<M, R>) =>
	ToastProvider(h, {
		props: { limit: 3, swipeDirections: ["down", "right"] },
		view: toasts =>
			page(
				toasts
					.viewport(
						h.div.class(
							cn(
								"pointer-events-none fixed inset-x-4 top-auto bottom-4 m-0 h-0 w-auto overflow-visible border-0 bg-transparent p-0 outline-none sm:inset-x-6 sm:bottom-6",
							),
						),
					)
					.children(
						...Arr.map(toasts.toasts, toast =>
							toasts
								.root({
									toast,
									element: h.div.class(
										cn(
											"group/toast pointer-events-auto absolute bottom-0 flex w-full touch-none items-center gap-1.5 rounded-lg border p-4 text-[13px] wrap-anywhere shadow-[0_4px_12px_--theme(--color-black/10%)] outline-none sm:w-89",
											"translate-x-(--toast-swipe-movement-x,0px) translate-y-[calc(var(--toast-swipe-movement-y,0px)-var(--toast-index)*14px)] scale-[calc(1-var(--toast-index)*0.05)] transition-[translate,scale,opacity] duration-400",
											"data-expanded:translate-y-[calc(var(--toast-swipe-movement-y,0px)-var(--toast-offset-y)-var(--toast-index)*14px)] data-expanded:scale-100",
											"data-ending-style:translate-y-full data-ending-style:opacity-0 data-limited:opacity-0 data-starting-style:translate-y-full data-starting-style:opacity-0",
											"focus-visible:ring-2 focus-visible:ring-ring motion-reduce:transition-opacity",
											toast.id === SUBSCRIBE_TOAST ? "inset-x-0 mx-auto" : "right-0",
											tones,
										),
									),
								})
								.children(
									toasts
										.close({
											toast,
											element: h.button
												.class(
													cn(
														"absolute top-0 left-0 z-10 flex size-5 translate-x-[-35%] translate-y-[-35%] items-center justify-center rounded-full border outline-none focus-visible:ring-2 focus-visible:ring-ring",
														tones,
													),
												)
												.attrs({ type: "button", "aria-label": "Close toast" }),
										})
										.children(Icon(h, X, cn("size-3 stroke-[1.5]"))),
									h.span
										.class(cn("mr-1 -ml-1 flex size-4 shrink-0 items-center"))
										.children(
											Icon(
												h,
												toast.type === "success" ? CircleCheck : OctagonX,
												cn("size-4 shrink-0"),
											),
										),
									h.div.class(cn("flex min-w-0 flex-1 flex-col gap-0.5")).children(
										toasts
											.title({ toast, element: h.div.class(cn("leading-normal font-medium")) })
											.children(toast.title),
										toast.description !== undefined &&
											toasts
												.description({
													toast,
													element: h.div.class(cn("leading-[1.4] font-normal")),
												})
												.children(toast.description),
									),
								),
						),
					),
			),
	})
