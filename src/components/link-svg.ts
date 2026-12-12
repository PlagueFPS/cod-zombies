import type { Styled } from "@/types/styled"
import type { Html } from "effect/ui/html"

export const LinkSVG = <M>(h: Html.H<M>, { class: className }: Styled = {}) =>
	h.svg
		.class(className ?? "")
		.attrs({
			viewBox: "0 0 16 16",
			height: "1rem",
			width: "1rem",
			role: "img",
			"aria-label": "Link",
		})
		.children(
			h.g.attrs({ "stroke-width": "1.2", fill: "none", stroke: "currentColor" }).children(
				h.path.attrs({
					fill: "none",
					"stroke-linecap": "round",
					"stroke-linejoin": "round",
					"stroke-miterlimit": "10",
					d: "M8.995,7.005 L8.995,7.005c1.374,1.374,1.374,3.601,0,4.975l-1.99,1.99c-1.374,1.374-3.601,1.374-4.975,0l0,0c-1.374-1.374-1.374-3.601,0-4.975 l1.748-1.698",
				}),
				h.path.attrs({
					fill: "none",
					"stroke-linecap": "round",
					"stroke-linejoin": "round",
					"stroke-miterlimit": "10",
					d: "M7.005,8.995 L7.005,8.995c-1.374-1.374-1.374-3.601,0-4.975l1.99-1.99c1.374-1.374,3.601-1.374,4.975,0l0,0c1.374,1.374,1.374,3.601,0,4.975 l-1.748,1.698",
				}),
			),
		)
