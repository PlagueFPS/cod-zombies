import type { InputOptions } from "@/components/ui/input"
import type { Html } from "effect/ui/html"
import { cn } from "cn"
import { TooltipShortcut } from "@/components/tooltip-shortcut"
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field"
import {
	InputGroup,
	InputGroupAddon,
	InputGroupButton,
	InputGroupInput,
} from "@/components/ui/input-group"
import { Spinner } from "@/components/ui/spinner"
import { Tooltip } from "@/components/ui/tooltip"

/** What a newsletter form's email field says about itself, whatever it is drawn by. */
export const emailAttrs = (id: string, invalid: boolean) =>
	({
		id,
		name: "email",
		type: "email",
		required: "",
		autocomplete: "email",
		placeholder: "you@example.com",
		"aria-invalid": invalid ? "true" : "false",
	}) as const

interface SubscribeViewOptions<M> extends Pick<InputOptions<M>, "control"> {
	readonly id: string
	readonly sending: boolean
	readonly error: string | undefined
	readonly submit: M
}

/** The newsletter sign-up in the footer. Both the form and its stand-in draw it, so the swap moves nothing. */
export const SubscribeView = <M>(
	h: Html.H<M>,
	{ id, control, sending, error, submit }: SubscribeViewOptions<M>,
) =>
	h.form
		.class("w-full")
		.on("submit", submit)
		.children(
			FieldGroup(h).children(
				Field(h, { invalid: error !== undefined }).children(
					FieldLabel(h, { for: id, class: "sr-only" }).children("Email Address"),
					InputGroup(h).children(
						InputGroupInput(h, { control }),
						InputGroupAddon(h).children(
							Tooltip(h, {
								trigger: InputGroupButton(h)
									.attr("type", "submit")
									.disabled(sending)
									.children(
										// The label keeps its place while pending and the spinner sits over it, so the button never resizes.
										h.span
											.class("relative inline-flex items-center justify-center")
											.children(
												h.span.class(cn({ invisible: sending })).children("Subscribe"),
												sending && Spinner(h, { class: "absolute" }),
											),
									),
								content: TooltipShortcut(h, { keys: "Mod+Enter" }),
							}),
						),
					),
					error !== undefined && FieldError(h).children(error),
				),
			),
		)
