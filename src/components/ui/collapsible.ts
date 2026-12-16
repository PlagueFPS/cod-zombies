import { cn } from "cn"

/** What a `Collapsible`'s panel opens and closes with, at the pace of the table of contents. */
export const collapsiblePanelClass = cn(
	"h-(--collapsible-panel-height) overflow-clip transition-[height] duration-200 ease-out data-ending-style:h-0 data-starting-style:h-0 motion-reduce:transition-none",
)
