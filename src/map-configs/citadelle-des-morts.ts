import type { MapConfig } from "@/data/interactive-map"
import { Option } from "effect"
import { perks, sharedMarkers, weapons } from "@/map-configs/markers"

export const config: MapConfig = {
	layers: [
		{
			id: "citadelle-des-morts",
			title: "Citadelle Des Morts",
			image: "/layers/citadelle-des-morts/citadelle-des-morts-layer.webp",
			markers: [
				{
					id: "town-square",
					type: "label",
					category: "general",
					title: "Town Square",
					description: "",
					icon: Option.none(),
					locations: [{ x: 0.5, y: 0.729 }],
				},
				{
					id: "tavern",
					type: "label",
					category: "general",
					title: "Tavern",
					description: "",
					icon: Option.none(),
					locations: [{ x: 0.45, y: 0.645 }],
				},
				{
					id: "tavern-cellar",
					type: "label",
					category: "general",
					title: "Tavern Cellar",
					description: "",
					icon: Option.none(),
					locations: [{ x: 0.494, y: 0.643 }],
				},
				{
					id: "nature-path",
					type: "label",
					category: "general",
					title: "Nature Path",
					description: "",
					icon: Option.none(),
					locations: [{ x: 0.35, y: 0.64 }],
				},
				{
					id: "hilltop",
					type: "label",
					category: "general",
					title: "Hilltop",
					description: "",
					icon: Option.none(),
					locations: [{ x: 0.365, y: 0.56 }],
				},
				{
					id: "village-ascent",
					type: "label",
					category: "general",
					title: "Village Ascent",
					description: "",
					icon: Option.none(),
					locations: [{ x: 0.65, y: 0.635 }],
				},
				{
					id: "upper-village",
					type: "label",
					category: "general",
					title: "Upper Village",
					description: "",
					icon: Option.none(),
					locations: [{ x: 0.65, y: 0.54 }],
				},
				{
					id: "courtyard",
					type: "label",
					category: "general",
					title: "Courtyard",
					description: "",
					icon: Option.none(),
					locations: [{ x: 0.502, y: 0.438 }],
				},
				{
					id: "hillside-ramparts",
					type: "label",
					category: "general",
					title: "Hillside Ramparts",
					description: "",
					icon: Option.none(),
					locations: [{ x: 0.4, y: 0.458, area: "courtyard" }],
				},
				{
					id: "village-ramparts",
					type: "label",
					category: "general",
					title: "Village Ramparts",
					description: "",
					icon: Option.none(),
					locations: [{ x: 0.6, y: 0.458, area: "courtyard" }],
				},
				{
					id: "entrance-hall",
					type: "label",
					category: "general",
					title: "Entrance Hall",
					description: "",
					icon: Option.none(),
					locations: [{ x: 0.5, y: 0.295 }],
				},
				{
					id: "dining-hall",
					type: "label",
					category: "general",
					title: "Dining Hall",
					description: "",
					icon: Option.none(),
					locations: [{ x: 0.56, y: 0.148 }],
				},
				{
					id: "alchemical-lab",
					type: "label",
					category: "general",
					title: "Alchemical Lab",
					description: "",
					icon: Option.none(),
					locations: [{ x: 0.485, y: 0.146 }],
				},
				{
					id: "sitting-rooms",
					type: "label",
					category: "general",
					title: "Sitting Rooms",
					description: "",
					icon: Option.none(),
					locations: [{ x: 0.412, y: 0.192 }],
				},
				{
					...sharedMarkers["ammo-cache"],
					locations: [
						{ x: 0.553, y: 0.724, area: "town-square" },
						{ x: 0.332, y: 0.549, area: "hilltop" },
						{ x: 0.475, y: 0.452, area: "courtyard" },
						{ x: 0.552, y: 0.498, area: "village-ramparts" },
						{ x: 0.5, y: 0.265, area: "entrance-hall" },
						{ x: 0.527, y: 0.191, area: "dining-hall" },
						{ x: 0.428, y: 0.215, area: "sitting-rooms" },
						{ x: 0.66, y: 0.602, area: "village-ascent" },
					],
				},
				{
					...sharedMarkers["armor-wall-buy"],
					locations: [
						{ x: 0.435, y: 0.673, title: "Tier II Armor", area: "tavern" },
						{ x: 0.485, y: 0.31, title: "Tier II Armor", area: "entrance-hall" },
						{ x: 0.468, y: 0.115, title: "Tier III Armor", area: "alchemical-lab" },
					],
				},
				{
					...sharedMarkers.arsenal,
					locations: [
						{ x: 0.5, y: 0.631, area: "tavern" },
						{ x: 0.53, y: 0.451, area: "courtyard" },
						{ x: 0.481, y: 0.17, area: "alchemical-lab" },
					],
				},
				{
					...sharedMarkers["crafting-table"],
					locations: [
						{ x: 0.486, y: 0.663, area: "tavern-cellar" },
						{ x: 0.466, y: 0.282, area: "entrance-hall" },
					],
				},
				{
					...sharedMarkers["door-buy"],
					locations: [
						{ x: 0.435, y: 0.718, area: "town-square" },
						{ x: 0.564, y: 0.706, area: "town-square" },
						{ x: 0.404, y: 0.481, area: "hillside-ramparts" },
						{ x: 0.595, y: 0.481, area: "village-ramparts" },
						{ x: 0.421, y: 0.376, area: "hillside-ramparts" },
						{ x: 0.579, y: 0.376, area: "village-ramparts" },
						{ x: 0.538, y: 0.26, area: "entrance-hall" },
						{ x: 0.525, y: 0.228, area: "entrance-hall" },
						{ x: 0.472, y: 0.228, area: "entrance-hall" },
						{ x: 0.45, y: 0.212, area: "sitting-rooms" },
						{ x: 0.563, y: 0.198, area: "dining-hall" },
						{ x: 0.596, y: 0.133, area: "dining-hall" },
						{ x: 0.385, y: 0.149, area: "sitting-rooms" },
					],
				},
				{
					...sharedMarkers.exfil,
					locations: [{ x: 0.475, y: 0.644, area: "tavern" }],
				},
				{
					...sharedMarkers["fast-travel"],
					locations: [
						{
							x: 0.5,
							y: 0.495,
							title: "Lion Cannon",
							description: "Use to Fast Travel to the Town Square after opening the Entrance Hall.",
							area: "courtyard",
						},
						{
							x: 0.5,
							y: 0.354,
							title: "Entrance Hall Door",
							description: "Blow open the door using the Lion Cannon to gain access.",
							area: "entrance-hall",
						},
					],
				},
				{
					...sharedMarkers["gobblegum-machine"],
					locations: [
						{ x: 0.465, y: 0.701, area: "town-square" },
						{ x: 0.532, y: 0.36, area: "courtyard" },
					],
				},
				{
					...sharedMarkers["mystery-box"],
					locations: [
						{ x: 0.447, y: 0.777, area: "town-square" },
						{ x: 0.663, y: 0.662, area: "village-ascent" },
						{ x: 0.426, y: 0.566, area: "hilltop" },
						{ x: 0.534, y: 0.3, area: "entrance-hall" },
					],
				},
				{
					...sharedMarkers.portal,
					locations: [
						{
							x: 0.508,
							y: 0.619,
							title: "Tavern Cellar Portal",
							description: "Teleport to the Entrance Hall.",
							area: "tavern-cellar",
						},
					],
				},
				{
					...sharedMarkers["rampage-inducer"],
					locations: [{ x: 0.541, y: 0.787, area: "town-square" }],
				},
				{
					...sharedMarkers.trap,
					locations: [
						{ x: 0.347, y: 0.554, title: "Points of Power Trap", area: "hilltop" },
						{ x: 0.63, y: 0.615, title: "Points of Power Trap", area: "village-ascent" },
						{ x: 0.5, y: 0.448, title: "Points of Power Trap", area: "courtyard" },
						{ x: 0.58, y: 0.481, title: "Oil Trap", area: "village-ramparts" },
						{ x: 0.604, y: 0.47, title: "Oil Trap", area: "village-ramparts" },
						{ x: 0.414, y: 0.481, title: "Oil Trap", area: "hillside-ramparts" },
						{ x: 0.402, y: 0.47, title: "Oil Trap", area: "hillside-ramparts" },
						{ x: 0.403, y: 0.183, title: "Points of Power Trap", area: "sitting-rooms" },
					],
				},
				{
					...sharedMarkers["audio-log"],
					locations: [
						{ x: 0.576, y: 0.497, title: "Good Afternoon Mr. Richtofen", area: "village-ramparts" },
						{ x: 0.378, y: 0.412, title: "You Would've Done the Same", area: "hillside-ramparts" },
						{ x: 0.431, y: 0.666, title: "Historically Speaking", area: "tavern" },
						{ x: 0.467, y: 0.345, title: "Do Your Damn Job", area: "entrance-hall" },
						{ x: 0.695, y: 0.598, title: "Survival of the Fittest", area: "village-ascent" },
						{ x: 0.323, y: 0.62, title: "The Foundling", area: "nature-path" },
						{ x: 0.417, y: 0.245, title: "New Horizons", area: "sitting-rooms" },
						{ x: 0.533, y: 0.202, title: "The Four Bastards", area: "dining-hall" },
					],
				},
				{
					...sharedMarkers.document,
					locations: [
						{
							x: 0.406,
							y: 0.579,
							title: "Family Book",
							description: "Shoot the stack of papers on the rafters in the barn.",
							area: "hilltop",
						},
						{
							x: 0.506,
							y: 0.658,
							title: "Some Context",
							description:
								"Use the Lion Cannon Fast Travel and spam interact when sliding on the Tavern roof to pick up the document.",
							area: "tavern",
						},
						{
							x: 0.505,
							y: 0.134,
							title: "Statuesque",
							description:
								"Interact with piles of books in the Alchemical Lab until the document drops out of one of them.",
							area: "alchemical-lab",
						},
						{
							x: 0.653,
							y: 0.622,
							title: "Intake Form",
							description: "Obtained from completing the Wishing Well side quest.",
							area: "village-ascent",
						},
					],
				},
				{
					...perks["der-wunderfizz"],
					locations: [{ x: 0.42, y: 0.619, area: "tavern" }],
				},
				{
					...perks["deadshot-daiquiri"],
					locations: [{ x: 0.378, y: 0.583, area: "hilltop" }],
				},
				{
					...perks["elemental-pop"],
					locations: [{ x: 0.377, y: 0.37, area: "hillside-ramparts" }],
				},
				{
					...perks.juggernog,
					locations: [{ x: 0.511, y: 0.31, area: "entrance-hall" }],
				},
				{
					...perks["melee-macchiato"],
					locations: [{ x: 0.622, y: 0.369, area: "village-ramparts" }],
				},
				{
					...perks["speed-cola"],
					locations: [{ x: 0.646, y: 0.507, area: "upper-village" }],
				},
				{
					...perks["stamin-up"],
					locations: [{ x: 0.381, y: 0.171, area: "sitting-rooms" }],
				},
				{
					...perks["vulture-aid"],
					locations: [{ x: 0.558, y: 0.084, area: "dining-hall" }],
				},
				{
					...weapons.gs45,
					locations: [{ x: 0.513, y: 0.668, area: "tavern" }],
				},
				{
					...weapons["kompakt-92"],
					locations: [{ x: 0.361, y: 0.603, area: "nature-path" }],
				},
				{
					...weapons.xm4,
					locations: [{ x: 0.618, y: 0.535, area: "upper-village" }],
				},
				{
					...weapons["lr-7.62"],
					locations: [{ x: 0.448, y: 0.499, area: "hillside-ramparts" }],
				},
				{
					...weapons["as-val"],
					locations: [{ x: 0.525, y: 0.406, area: "courtyard" }],
				},
				{
					...weapons["tanto.22"],
					locations: [{ x: 0.524, y: 0.144, area: "dining-hall" }],
				},
				{
					...weapons["marine-sp"],
					locations: [{ x: 0.413, y: 0.225, area: "sitting-rooms" }],
				},
			],
		},
		{
			id: "underground",
			title: "Underground",
			image: "/layers/citadelle-des-morts/citadelle-des-morts-underground-layer.webp",
			markers: [
				{
					id: "undercroft",
					type: "label",
					category: "general",
					title: "Undercroft",
					description: "",
					icon: Option.none(),
					locations: [{ x: 0.404, y: 0.25 }],
				},
				{
					id: "dungeon",
					type: "label",
					category: "general",
					title: "Dungeon",
					description: "",
					icon: Option.none(),
					locations: [{ x: 0.599, y: 0.234 }],
				},
				{
					id: "oubilette-room",
					type: "label",
					category: "general",
					title: "Oubilette Room",
					description: "",
					icon: Option.none(),
					locations: [{ x: 0.501, y: 0.301 }],
				},
				{
					...sharedMarkers["ammo-cache"],
					locations: [
						{ x: 0.408, y: 0.219, area: "undercroft" },
						{ x: 0.641, y: 0.246, area: "dungeon" },
						{ x: 0.466, y: 0.302, area: "oubilette-room" },
					],
				},
				{
					...sharedMarkers["armor-wall-buy"],
					locations: [{ x: 0.513, y: 0.276, title: "Tier III Armor", area: "oubilette-room" }],
				},
				{
					...sharedMarkers["door-buy"],
					locations: [
						{ x: 0.373, y: 0.203, area: "undercroft" },
						{ x: 0.436, y: 0.266, area: "undercroft" },
						{ x: 0.462, y: 0.266, area: "oubilette-room" },
						{ x: 0.54, y: 0.324, area: "oubilette-room" },
						{ x: 0.569, y: 0.292, area: "dungeon" },
						{ x: 0.646, y: 0.189, area: "dungeon" },
					],
				},
				{
					...sharedMarkers["fast-travel"],
					locations: [
						{
							x: 0.499,
							y: 0.36,
							title: "Cave Slide",
							description: "Use to Fast Travel to the Tavern Cellar.",
							area: "oubilette-room",
						},
					],
				},
				{
					...sharedMarkers["gobblegum-machine"],
					locations: [{ x: 0.49, y: 0.248, area: "oubilette-room" }],
				},
				{
					...sharedMarkers["mystery-box"],
					locations: [
						{ x: 0.375, y: 0.265, area: "undercroft" },
						{ x: 0.61, y: 0.254, area: "dungeon" },
					],
				},
				{
					...sharedMarkers["pack-a-punch"],
					locations: [{ x: 0.487, y: 0.33, area: "oubilette-room" }],
				},
				{
					...sharedMarkers.trap,
					locations: [
						{ x: 0.5, y: 0.293, title: "Points of Power Trap", area: "oubilette-room" },
						{ x: 0.624, y: 0.235, title: "Points of Power Trap", area: "dungeon" },
					],
				},
				{
					...sharedMarkers["audio-log"],
					locations: [
						{ x: 0.376, y: 0.306, title: "Get It Done", area: "undercroft" },
						{ x: 0.587, y: 0.228, title: "Fair Enough", area: "dungeon" },
					],
				},
				{
					...perks["quick-revive"],
					locations: [{ x: 0.58, y: 0.207, area: "dungeon" }],
				},
				{
					...weapons["gpmg-7"],
					locations: [{ x: 0.41, y: 0.188, area: "undercroft" }],
				},
				{
					...weapons.ksv,
					locations: [{ x: 0.629, y: 0.19, area: "dungeon" }],
				},
			],
		},
	],
}
