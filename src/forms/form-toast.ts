import type { FormResult } from "@/forms/api"
import type { ToastRequest } from "effect/ui/kit"
import { Data } from "effect"

/** The id of the newsletter form's toast, which shows in its own place. */
export const SUBSCRIBE_TOAST = "Subscribe"

const Toasts = Data.taggedEnum<ToastRequest>()

/** The toast that reports how sending a form went. A form has one, so sending again replaces it. */
export const formToast = (
	form: string,
	result: FormResult,
	titles: { readonly sent: string; readonly failed: string },
): ToastRequest =>
	Toasts.RequestedAdd({
		toast: {
			id: form,
			type: result.success ? "success" : "error",
			title: result.success ? titles.sent : titles.failed,
			description: result.message,
			timeout: 5000,
			priority: result.success ? "low" : "high",
		},
	})
