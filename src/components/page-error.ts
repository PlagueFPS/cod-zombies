import type { Html } from "effect/ui/html"
import { FeedbackForm } from "@/components/lazy-forms"
import { Button } from "@/components/ui/button"
import { ErrorDescription, ErrorTitle } from "@/components/ui/error"

/** Stands in for a page that failed to load or draw. */
export const PageError = <M>(
	h: Html.H<M>,
	{ path, onRetry }: { readonly path: string; readonly onRetry: M },
) =>
	h.div
		.class("flex h-[75vh] flex-col items-center justify-center gap-16")
		.children(
			h.div
				.class("mx-auto flex flex-col items-center justify-center gap-4")
				.children(
					ErrorTitle(h).children("Oh no! Something went wrong!"),
					ErrorDescription(h, { class: "text-center" }).children(
						`An error occurred while viewing ${path}, if you continue to experience this error please use our feedback form to report the issue`,
					),
				),
			h.div
				.class("flex items-center justify-center gap-4")
				.children(
					FeedbackForm(h, { key: "page error", props: {} }),
					Button(h, { variant: "destructive" }).on("click", onRetry).children("Try again"),
				),
		)
