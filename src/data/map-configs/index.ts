import type { InteractiveMapKey, MapConfig } from "@/data/interactive-map"

export type MapConfigLoader = () => Promise<{ readonly config: MapConfig }>

/** Loads each map's layers and markers, in a chunk of its own, so a page loads only its map's. */
export const MAP_CONFIGS: Readonly<Record<InteractiveMapKey, MapConfigLoader>> = {
	"ashes-of-the-damned": () => import("./ashes-of-the-damned"),
	"astra-malorum": () => import("./astra-malorum"),
	"citadelle-des-morts": () => import("./citadelle-des-morts"),
	kowakujo: () => import("./kowakujo"),
	"liberty-falls": () => import("./liberty-falls"),
	"paradox-junction": () => import("./paradox-junction"),
	reckoning: () => import("./reckoning"),
	"rex-infernus": () => import("./rex-infernus"),
	"shattered-veil": () => import("./shattered-veil"),
	terminus: () => import("./terminus"),
	"the-tomb": () => import("./the-tomb"),
	totenreich: () => import("./totenreich"),
}
