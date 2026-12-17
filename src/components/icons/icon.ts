import type { Html } from "effect/ui/html"
import type { IconNode } from "lucide"
import { Array as Arr, Record as Rec } from "effect"

/** A Lucide icon, drawn in the text color and hidden from screen readers: `Icon(h, Moon, "size-4")`. */
export const Icon = <M>(h: Html.H<M>, icon: IconNode, className?: string) =>
	h.svg
		.class(className)
		.attrs({
			xmlns: "http://www.w3.org/2000/svg",
			width: "24",
			height: "24",
			viewBox: "0 0 24 24",
			fill: "none",
			stroke: "currentColor",
			"stroke-width": "2",
			"stroke-linecap": "round",
			"stroke-linejoin": "round",
			"aria-hidden": "true",
		})
		.children(...Arr.map(icon, ([tag, attributes]) => h.el(tag).attrs(Rec.map(attributes, String))))
