import type { TbfbDiskSymbolId } from "@/data/tbfb-disk-paths"
import type { CommonSVGProps } from "@/types/svgs"
import type { ReactNode } from "react"
import { Array as Arr, Option, Predicate } from "effect"
import ChevronSymbol from "@/components/floppy-symbols/chevron"
import ChevronBarSymbol from "@/components/floppy-symbols/chevron-bar"
import CornerBracketsSymbol from "@/components/floppy-symbols/corner-brackets"
import EagleSymbol from "@/components/floppy-symbols/eagle"
import FourTrianglesSymbol from "@/components/floppy-symbols/four-triangles"
import LambdaSymbol from "@/components/floppy-symbols/lambda"
import SlantedNSymbol from "@/components/floppy-symbols/n"
import SkewedPlusSymbol from "@/components/floppy-symbols/plus"
import TripleSlashSymbol from "@/components/floppy-symbols/triple-slash"
import WingsDiamondSymbol from "@/components/floppy-symbols/wings-diamond"
import WingsTriangleSymbol from "@/components/floppy-symbols/wings-triangle"
import XSymbol from "@/components/floppy-symbols/x"

export const TBFB_DISK_SYMBOLS = [
	{ id: "x", label: "X", Icon: XSymbol },
	{ id: "n", label: "Slanted N", Icon: SlantedNSymbol },
	{ id: "four-triangles", label: "Four triangles", Icon: FourTrianglesSymbol },
	{ id: "corner-brackets", label: "Corner brackets", Icon: CornerBracketsSymbol },
	{ id: "chevron", label: "Chevron", Icon: ChevronSymbol },
	{ id: "wings-diamond", label: "Wings and diamond", Icon: WingsDiamondSymbol },
	{ id: "triple-slash", label: "Three slashes", Icon: TripleSlashSymbol },
	{ id: "plus", label: "Skewed plus", Icon: SkewedPlusSymbol },
	{ id: "eagle", label: "Eagle", Icon: EagleSymbol },
	{ id: "lambda", label: "Lambda", Icon: LambdaSymbol },
	{ id: "wings-triangle", label: "Wings and triangle", Icon: WingsTriangleSymbol },
	{ id: "chevron-bar", label: "Chevron bar", Icon: ChevronBarSymbol },
] as const satisfies readonly {
	id: TbfbDiskSymbolId
	label: string
	Icon: (props: CommonSVGProps) => ReactNode
}[]

export type TbfbDiskSymbol = (typeof TBFB_DISK_SYMBOLS)[number]

export function getTbfbDiskSymbol(id: TbfbDiskSymbolId): TbfbDiskSymbol {
	const symbol = Option.getOrUndefined(Arr.findFirst(TBFB_DISK_SYMBOLS, entry => entry.id === id))

	if (!(Predicate.isNotNullish(symbol) && Predicate.isTruthy(symbol))) {
		throw new Error(`Unknown disk symbol: ${id}`)
	}

	return symbol
}
