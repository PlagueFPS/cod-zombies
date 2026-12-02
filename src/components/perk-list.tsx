import type { ReactNode } from "react"

/** Stacks `PerkTooltip`s in a table cell, for the perk loadouts in Black Ops 4 guides. */
export default function PerkList({ children }: { children: ReactNode }) {
	return <div className="flex flex-col items-start gap-1">{children}</div>
}
