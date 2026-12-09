import type { MapConfig } from "@/data/interactive-map"
import { Option } from "effect"
import { perks, sharedMarkers, weapons } from "@/map-configs/markers"

export const config: MapConfig = {
	layers: [
		{
			id: "the-tomb",
			title: "The Tomb",
			image: "/layers/the-tomb/the-tomb-layer.webp",
			markers: [
				{
					id: "dig-site",
					type: "label",
					category: "general",
					title: "Dig Site",
					description: "",
					icon: Option.none(),
					locations: [{ x: 0.168, y: 0.514 }],
				},
				{
					id: "roman-mausoleum",
					type: "label",
					category: "general",
					title: "Roman Mausoleum",
					description: "",
					icon: Option.none(),
					locations: [{ x: 0.303, y: 0.492 }],
				},
				{
					id: "tombs",
					type: "label",
					category: "general",
					title: "Tombs",
					description: "",
					icon: Option.none(),
					locations: [{ x: 0.305, y: 0.413 }],
				},
				{
					id: "shrine-of-the-hierophants",
					type: "label",
					category: "general",
					title: "Shrine of the Hierophants",
					description: "",
					icon: Option.none(),
					locations: [{ x: 0.488, y: 0.37 }],
				},
				{
					id: "neolithic-catacombs",
					type: "label",
					category: "general",
					title: "Neolithic Catacombs",
					description: "",
					icon: Option.none(),
					locations: [{ x: 0.325, y: 0.63 }],
				},
				{
					id: "ossurary",
					type: "label",
					category: "general",
					title: "Ossurary",
					description: "",
					icon: Option.none(),
					locations: [{ x: 0.493, y: 0.604 }],
				},
				{
					id: "subterranean-temple",
					type: "label",
					category: "general",
					title: "Subterranean Temple",
					description: "",
					icon: Option.none(),
					locations: [{ x: 0.636, y: 0.5 }],
				},
				{
					id: "deep-excavation",
					type: "label",
					category: "general",
					title: "Deep Excavation",
					description: "",
					icon: Option.none(),
					locations: [{ x: 0.813, y: 0.5 }],
				},
				{
					id: "aether-lantern",
					category: "objectives",
					title: "Dark Aether Lantern",
					description:
						"Creates a pool of fire underneath the lantern when shot, damaging zombies and players. Freezing three in quick succession is required for the Ice Staff upgrade quest.",
					icon: Option.some("/icons/objectives/aether-lantern.webp"),
					locations: [
						{ x: 0.246, y: 0.412 },
						{ x: 0.318, y: 0.431 },
						{ x: 0.318, y: 0.391 },
						{ x: 0.359, y: 0.413 },
						{ x: 0.475, y: 0.385 },
						{ x: 0.628, y: 0.413 },
						{ x: 0.626, y: 0.45 },
						{ x: 0.626, y: 0.54 },
						{ x: 0.532, y: 0.604 },
						{ x: 0.335, y: 0.576 },
						{ x: 0.254, y: 0.617 },
						{ x: 0.812, y: 0.512 },
						{ x: 0.812, y: 0.486 },
						{ x: 0.461, y: 0.368 },
						{ x: 0.502, y: 0.385 },
						{ x: 0.516, y: 0.37 },
						{ x: 0.347, y: 0.63 },
						{ x: 0.526, y: 0.664 },
						{ x: 0.64, y: 0.593 },
						{ x: 0.559, y: 0.395 },
						{ x: 0.286, y: 0.649 },
						{ x: 0.485, y: 0.627 },
					],
				},
				{
					id: "dig-spot",
					category: "objectives",
					title: "Dig Spot",
					description:
						"Use a shovel to potentially get salvage, equipment, and other items. Digging with Death Perception allows you to get Ancient Gems for the Free Raygun side quest.",
					icon: Option.some("/icons/objectives/dig-site.webp"),
					locations: [
						{ x: 0.127, y: 0.502 },
						{ x: 0.32, y: 0.625 },
						{ x: 0.521, y: 0.623 },
						{ x: 0.409, y: 0.653 },
						{ x: 0.688, y: 0.571 },
						{ x: 0.865, y: 0.488 },
						{ x: 0.765, y: 0.45 },
						{ x: 0.502, y: 0.424 },
						{ x: 0.458, y: 0.335 },
						{ x: 0.314, y: 0.378 },
						{ x: 0.121, y: 0.54 },
					],
				},
				{
					...sharedMarkers.shovel,
					locations: [
						{ x: 0.304, y: 0.426 },
						{ x: 0.477, y: 0.63 },
						{ x: 0.89, y: 0.52 },
						{ x: 0.69, y: 0.48 },
					],
				},
				{
					...sharedMarkers["ammo-cache"],
					locations: [
						{ x: 0.157, y: 0.573 },
						{ x: 0.291, y: 0.427 },
						{ x: 0.443, y: 0.412 },
						{ x: 0.257, y: 0.592 },
						{ x: 0.491, y: 0.629 },
						{ x: 0.608, y: 0.557 },
						{ x: 0.798, y: 0.431 },
					],
				},
				{
					...sharedMarkers["armor-wall-buy"],
					locations: [
						{ x: 0.216, y: 0.509, title: "Tier II Armor" },
						{ x: 0.807, y: 0.512, title: "Tier III Armor" },
						{
							x: 0.323,
							y: 0.5,
							title: "Golden Armor",
							description: "Available after completing the Golden Armor side quest.",
						},
					],
				},
				{
					...sharedMarkers.arsenal,
					locations: [
						{ x: 0.219, y: 0.558 },
						{ x: 0.78, y: 0.542 },
					],
				},
				{
					...sharedMarkers["crafting-table"],
					locations: [
						{ x: 0.362, y: 0.578 },
						{ x: 0.567, y: 0.381 },
					],
				},
				{
					...sharedMarkers["door-buy"],
					locations: [
						{ x: 0.201, y: 0.595 },
						{ x: 0.217, y: 0.419 },
						{ x: 0.367, y: 0.413 },
						{ x: 0.375, y: 0.613 },
						{ x: 0.574, y: 0.404 },
						{ x: 0.609, y: 0.591 },
					],
				},
				{
					...sharedMarkers.exfil,
					locations: [{ x: 0.281, y: 0.541 }],
				},
				{
					...sharedMarkers["gobblegum-machine"],
					locations: [
						{ x: 0.139, y: 0.461 },
						{ x: 0.5, y: 0.387 },
						{ x: 0.514, y: 0.612 },
					],
				},
				{
					...sharedMarkers["mystery-box"],
					locations: [
						{ x: 0.179, y: 0.417 },
						{ x: 0.292, y: 0.456 },
						{ x: 0.319, y: 0.679 },
						{ x: 0.558, y: 0.593 },
						{ x: 0.528, y: 0.416 },
					],
				},
				{
					...sharedMarkers["pack-a-punch"],
					locations: [{ x: 0.318, y: 0.482 }],
				},
				{
					...sharedMarkers.portal,
					locations: [
						{
							x: 0.307,
							y: 0.528,
							title: "Dark Aether Nexus Portal",
							description: "Teleport to the Dark Aether Nexus",
						},
						{
							x: 0.489,
							y: 0.423,
							title: "Dark Aether Nexus Portal",
							description: "Teleport to the Dark Aether Nexus",
						},
						{
							x: 0.498,
							y: 0.542,
							title: "Dark Aether Nexus Portal",
							description: "Teleport to the Dark Aether Nexus",
						},
						{
							x: 0.574,
							y: 0.498,
							title: "Dark Aether Nexus Portal",
							description: "Teleport to the Dark Aether Nexus",
						},
					],
				},
				{
					...sharedMarkers["rampage-inducer"],
					locations: [{ x: 0.098, y: 0.5 }],
				},
				{
					...sharedMarkers.trap,
					locations: [
						{ x: 0.398, y: 0.419, title: "Arrow Trap" },
						{ x: 0.42, y: 0.397, title: "Arrow Trap" },
						{ x: 0.42, y: 0.592, title: "Arrow Trap" },
						{ x: 0.456, y: 0.598, title: "Arrow Trap" },
						{ x: 0.415, y: 0.655, title: "Arrow Trap" },
						{ x: 0.455, y: 0.666, title: "Arrow Trap" },
					],
				},
				{
					...sharedMarkers["audio-log"],
					locations: [
						{ x: 0.306, y: 0.543, title: "Look At All The Bodies" },
						{ x: 0.12, y: 0.444, title: "The Infamous Mr. Rhodes" },
						{ x: 0.198, y: 0.53, title: "Retirement Plan" },
						{ x: 0.251, y: 0.425, title: "Grave Robbers" },
						{ x: 0.456, y: 0.342, title: "Spring Time" },
						{ x: 0.549, y: 0.406, title: "Against A Wall" },
						{ x: 0.648, y: 0.486, title: "The Knaves" },
						{ x: 0.786, y: 0.463, title: "Deep Trouble" },
						{ x: 0.302, y: 0.569, title: "A Fabrication" },
						{ x: 0.525, y: 0.615, title: "Making A Monacle" },
					],
				},
				{
					...sharedMarkers.document,
					locations: [
						{
							x: 0.861,
							y: 0.452,
							title: "Potts And Pains Pt 1",
							description: "Shoot the vase on the outside of the map to drop the document.",
						},
						{
							x: 0.574,
							y: 0.516,
							title: "Potts And Pains Pt 2",
							description: "Shoot the vase above the portal to drop the document.",
						},
						{
							x: 0.521,
							y: 0.333,
							title: "Potts And Pains Pt 3",
							description: "Shoot the vase above Stamin-Up to drop the document.",
						},
						{
							x: 0.566,
							y: 0.622,
							title: "Potts And Pains Pt 4",
							description: "Obtained from completing the Zombie Soliders side quest.",
						},
						{
							x: 0.356,
							y: 0.354,
							title: "Potts And Pains Pt 5",
							description: "Obtained from completing the Free Ray Gun side quest.",
						},
					],
				},
				{
					...perks["phd-flopper"],
					locations: [{ x: 0.148, y: 0.601 }],
				},
				{
					...perks["death-perception"],
					locations: [{ x: 0.291, y: 0.37 }],
				},
				{
					...perks["quick-revive"],
					locations: [{ x: 0.897, y: 0.496 }],
				},
				{
					...perks["speed-cola"],
					locations: [{ x: 0.592, y: 0.656 }],
				},
				{
					...perks["stamin-up"],
					locations: [{ x: 0.487, y: 0.314 }],
				},
				{
					...perks["deadshot-daiquiri"],
					locations: [{ x: 0.281, y: 0.618 }],
				},
				{
					...weapons["marine-sp"],
					locations: [{ x: 0.272, y: 0.477 }],
				},
				{
					...weapons["tanto.22"],
					locations: [{ x: 0.316, y: 0.407 }],
				},
				{
					...weapons["ak-74"],
					locations: [{ x: 0.432, y: 0.347 }],
				},
				{
					...weapons["kompakt-92"],
					locations: [{ x: 0.322, y: 0.609 }],
				},
				{
					...weapons.xm4,
					locations: [{ x: 0.505, y: 0.682 }],
				},
				{
					...weapons["gpmg-7"],
					locations: [{ x: 0.68, y: 0.476 }],
				},
			],
		},
		{
			id: "dark-aether-nexus",
			title: "Dark Aether Nexus",
			image: "/layers/the-tomb/the-tomb-dark-aether-nexus-layer.webp",
			markers: [
				{
					id: "dark-aether-nexus",
					type: "label",
					category: "general",
					title: "Dark Aether Nexus",
					description: "",
					icon: Option.none(),
					locations: [{ x: 0.502, y: 0.488 }],
				},
				{
					...sharedMarkers["ammo-cache"],
					locations: [
						{ x: 0.464, y: 0.645 },
						{ x: 0.65, y: 0.477 },
						{ x: 0.482, y: 0.344 },
					],
				},
				{
					...sharedMarkers["crafting-table"],
					locations: [{ x: 0.369, y: 0.469 }],
				},
				{
					...sharedMarkers["pack-a-punch"],
					locations: [{ x: 0.468, y: 0.516 }],
				},
				{
					...sharedMarkers.portal,
					locations: [
						{
							x: 0.261,
							y: 0.488,
							title: "Ossurary Portal",
							description: "Teleport to the Ossurary",
						},
						{
							x: 0.496,
							y: 0.278,
							title: "Dig Site Portal",
							description: "Teleport to the Dig Site",
						},
						{
							x: 0.74,
							y: 0.483,
							title: "Shrine of the Hierophants Portal",
							description: "Teleport to the Shrine of the Hierophants.",
						},
						{
							x: 0.506,
							y: 0.736,
							title: "Subterranean Temple Portal",
							description: "Teleport to the Subterranean Temple",
						},
					],
				},
				{
					...sharedMarkers["audio-log"],
					locations: [{ x: 0.356, y: 0.511, title: "Tortured Artist" }],
				},
				{
					...perks["der-wunderfizz"],
					locations: [{ x: 0.352, y: 0.541 }],
				},
				{
					...perks.juggernog,
					locations: [{ x: 0.63, y: 0.435 }],
				},
			],
		},
	],
}
