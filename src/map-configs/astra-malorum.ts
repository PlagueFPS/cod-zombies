import type { MapConfig } from "@/data/interactive-map"
import { Option } from "effect"
import { perks, sharedMarkers, weapons } from "@/map-configs/markers"

export const config: MapConfig = {
	layers: [
		{
			id: "main-map",
			title: "Main Map",
			image: "/layers/astra-malorum/astra-malorum-layer.webp",
			markers: [
				{
					id: "crash-site",
					title: "Crash Site",
					type: "label",
					category: "general",
					description: "",
					icon: Option.none(),
					locations: [{ x: 0.504, y: 0.709 }],
				},
				{
					id: "the-luminarium",
					title: "The Luminarium",
					type: "label",
					category: "general",
					description: "",
					icon: Option.none(),
					locations: [{ x: 0.39, y: 0.508 }],
				},
				{
					id: "museum-infinitum",
					title: "Museum Infinitum",
					type: "label",
					category: "general",
					description: "",
					icon: Option.none(),
					locations: [{ x: 0.515, y: 0.6 }],
				},
				{
					id: "machina-astralis",
					title: "Machina Astralis",
					type: "label",
					category: "general",
					description: "",
					icon: Option.none(),
					locations: [{ x: 0.68, y: 0.498 }],
				},
				{
					id: "the-veilwalk",
					title: "The Veilwalk",
					type: "label",
					category: "general",
					description: "",
					icon: Option.none(),
					locations: [{ x: 0.662, y: 0.357 }],
				},
				{
					id: "abyssal-rim",
					title: "Abyssal Rim",
					type: "label",
					category: "general",
					description: "",
					icon: Option.none(),
					locations: [{ x: 0.457, y: 0.313 }],
				},
				{
					id: "observatory-dome",
					title: "Observatory Dome",
					type: "label",
					category: "general",
					description: "",
					icon: Option.none(),
					locations: [{ x: 0.581, y: 0.284 }],
				},
				{
					id: "stargazers-courtyard",
					title: "Stargazer's Courtyard",
					type: "label",
					category: "general",
					description: "",
					icon: Option.none(),
					locations: [{ x: 0.531, y: 0.447 }],
				},
				{
					id: "scholars-way",
					title: "Scholar's Way",
					type: "label",
					category: "general",
					description: "",
					icon: Option.none(),
					locations: [{ x: 0.588, y: 0.574 }],
				},
				{
					...sharedMarkers["mister-peeks"],
					locations: [
						{ x: 0.5, y: 0.757, area: "crash-site" },
						{ x: 0.575, y: 0.627, area: "museum-infinitum" },
						{ x: 0.572, y: 0.602, area: "museum-infinitum" },
						{ x: 0.465, y: 0.588, area: "museum-infinitum" },
						{ x: 0.707, y: 0.47, area: "machina-astralis" },
						{ x: 0.425, y: 0.298, area: "abyssal-rim" },
						{ x: 0.582, y: 0.266, area: "observatory-dome" },
					],
				},
				{
					...sharedMarkers["aether-crystal"],
					locations: [
						{ x: 0.49, y: 0.719, area: "crash-site" },
						{ x: 0.485, y: 0.617, area: "museum-infinitum" },
						{ x: 0.438, y: 0.563, area: "the-luminarium" },
						{ x: 0.476, y: 0.528, area: "stargazers-courtyard" },
						{ x: 0.6, y: 0.562, area: "scholars-way" },
						{ x: 0.536, y: 0.47, area: "stargazers-courtyard" },
						{ x: 0.506, y: 0.403, area: "stargazers-courtyard" },
						{ x: 0.561, y: 0.469, area: "stargazers-courtyard" },
						{ x: 0.568, y: 0.391, area: "stargazers-courtyard" },
						{ x: 0.569, y: 0.337, area: "stargazers-courtyard" },
						{ x: 0.427, y: 0.355, area: "abyssal-rim" },
						{ x: 0.676, y: 0.329, area: "the-veilwalk" },
					],
				},
				{
					...sharedMarkers["ammo-cache"],
					icon: Option.some("/icons/equipment/ammo-cache-bo7.webp"),
					locations: [
						{ x: 0.516, y: 0.678, area: "crash-site" },
						{ x: 0.521, y: 0.559, area: "museum-infinitum" },
						{ x: 0.436, y: 0.503, area: "the-luminarium" },
						{ x: 0.524, y: 0.494, area: "stargazers-courtyard" },
						{ x: 0.412, y: 0.336, area: "abyssal-rim" },
						{ x: 0.645, y: 0.468, area: "machina-astralis" },
						{ x: 0.685, y: 0.353, area: "the-veilwalk" },
						{ x: 0.586, y: 0.238, area: "observatory-dome" },
						{ x: 0.642, y: 0.535, area: "machina-astralis" },
					],
				},
				{
					...sharedMarkers["armor-wall-buy"],
					locations: [
						{ x: 0.528, y: 0.391, area: "stargazers-courtyard" },
						{ x: 0.477, y: 0.276, area: "abyssal-rim" },
						{ x: 0.7, y: 0.499, area: "machina-astralis" },
					],
				},
				{
					...sharedMarkers.arsenal,
					locations: [
						{ x: 0.348, y: 0.493, area: "the-luminarium" },
						{ x: 0.624, y: 0.505, area: "machina-astralis" },
					],
				},
				{
					...sharedMarkers["crafting-table"],
					locations: [
						{ x: 0.498, y: 0.543, area: "museum-infinitum" },
						{ x: 0.531, y: 0.277, area: "abyssal-rim" },
					],
				},
				{
					...sharedMarkers["door-buy"],
					locations: [
						{ x: 0.52, y: 0.632, area: "museum-infinitum" },
						{ x: 0.431, y: 0.623, area: "crash-site" },
						{ x: 0.565, y: 0.575, area: "scholars-way" },
						{ x: 0.41, y: 0.455, area: "the-luminarium" },
						{ x: 0.682, y: 0.466, area: "machina-astralis" },
						{ x: 0.701, y: 0.426, area: "machina-astralis" },
						{ x: 0.644, y: 0.296, area: "the-veilwalk" },
						{ x: 0.541, y: 0.258, area: "abyssal-rim" },
					],
				},
				{
					...sharedMarkers["power-door"],
					locations: [
						{ x: 0.51, y: 0.538, area: "museum-infinitum" },
						{ x: 0.465, y: 0.517, area: "the-luminarium" },
						{ x: 0.612, y: 0.494, area: "machina-astralis" },
						{ x: 0.576, y: 0.33, area: "observatory-dome" },
					],
				},
				{
					...sharedMarkers.exfil,
					icon: Option.some("/icons/equipment/exfil-bo7.webp"),
					locations: [
						{ x: 0.496, y: 0.424, area: "stargazers-courtyard" },
						{ x: 0.628, y: 0.297, area: "observatory-dome" },
						{ x: 0.494, y: 0.632, area: "museum-infinitum" },
					],
				},
				{
					...sharedMarkers.portal,
					locations: [
						{
							x: 0.453,
							y: 0.696,
							title: "Observatory Dome Portal",
							description: "Travel to Observatory Dome",
							area: "crash-site",
						},
						{
							x: 0.636,
							y: 0.276,
							title: "Crash Site Portal",
							description: "Travel to Crash Site",
							area: "observatory-dome",
						},
						{
							x: 0.68,
							y: 0.496,
							title: "Mars Portal",
							description: "Teleport to Mars after completing most of the main quest.",
							area: "machina-astralis",
						},
					],
				},
				{
					...sharedMarkers["gobblegum-machine"],
					locations: [
						{ x: 0.445, y: 0.622, area: "crash-site" },
						{ x: 0.583, y: 0.354, area: "stargazers-courtyard" },
					],
				},
				{
					...sharedMarkers["mystery-box"],
					locations: [
						{ x: 0.428, y: 0.65, area: "crash-site" },
						{ x: 0.396, y: 0.478, area: "the-luminarium" },
						{ x: 0.662, y: 0.531, area: "machina-astralis" },
						{ x: 0.559, y: 0.48, area: "stargazers-courtyard" },
						{ x: 0.495, y: 0.314, area: "abyssal-rim" },
						{ x: 0.508, y: 0.585, area: "museum-infinitum" },
					],
				},
				{
					...sharedMarkers["pack-a-punch"],
					locations: [{ x: 0.582, y: 0.271, area: "observatory-dome" }],
				},
				{
					...sharedMarkers["rampage-inducer"],
					locations: [{ x: 0.454, y: 0.667, area: "crash-site" }],
				},
				{
					...sharedMarkers.trap,
					locations: [
						{
							x: 0.391,
							y: 0.524,
							title: "Stellar Dissector",
							description: "Cut up zombies with fatal laser beams.",
							area: "the-luminarium",
						},
						{
							x: 0.534,
							y: 0.403,
							title: "Apogee Annihilator",
							description: "Bomb zombies with Astronomer Rockets.",
							area: "stargazers-courtyard",
						},
					],
				},
				{
					...sharedMarkers.document,
					locations: [
						{
							x: 0.436,
							y: 0.515,
							title: "Immense Power",
							description:
								"Obtained by shooting the hanging planets in the correct order from the sun.",
							area: "the-luminarium",
						},
						{
							x: 0.439,
							y: 0.301,
							title: "Their Town",
							area: "abyssal-rim",
						},
						{
							x: 0.679,
							y: 0.439,
							title: "Eventful",
							description: "Obtained by shooting the stack of papers on the table.",
							area: "machina-astralis",
						},
					],
				},
				{
					...sharedMarkers["audio-log"],
					locations: [
						{ x: 0.394, y: 0.551, title: "Fools", area: "the-luminarium" },
						{ x: 0.546, y: 0.234, title: "Planets", area: "observatory-dome" },
						{ x: 0.67, y: 0.317, title: "Dual Functions", area: "the-veilwalk" },
						{ x: 0.727, y: 0.501, title: "Robotics", area: "machina-astralis" },
					],
				},
				{
					...perks["der-wunderfizz"],
					locations: [{ x: 0.511, y: 0.458, area: "stargazers-courtyard" }],
				},
				{
					...perks.juggernog,
					locations: [{ x: 0.418, y: 0.519, area: "the-luminarium" }],
				},
				{
					...perks["quick-revive"],
					locations: [{ x: 0.489, y: 0.65, area: "crash-site" }],
				},
				{
					...perks["speed-cola"],
					locations: [{ x: 0.528, y: 0.582, area: "museum-infinitum" }],
				},
				{
					...perks["stamin-up"],
					locations: [{ x: 0.713, y: 0.436, area: "machina-astralis" }],
				},
				{
					...perks["wisp-tea"],
					locations: [{ x: 0.462, y: 0.265, area: "abyssal-rim" }],
				},
				{
					...perks["mule-kick"],
					locations: [{ x: 0.652, y: 0.345, area: "the-veilwalk" }],
				},
				{
					...weapons.akita,
					locations: [{ x: 0.714, y: 0.53, area: "machina-astralis" }],
				},
				{
					...weapons["m34-novaline"],
					locations: [{ x: 0.433, y: 0.534, area: "the-luminarium" }],
				},
				{
					...weapons["shadow-sk"],
					locations: [{ x: 0.456, y: 0.363, area: "abyssal-rim" }],
				},
				{
					...weapons["x9-maverick"],
					locations: [{ x: 0.598, y: 0.323, area: "observatory-dome" }],
				},
				{
					...weapons.xm325,
					locations: [{ x: 0.566, y: 0.442, area: "stargazers-courtyard" }],
				},
				{
					...weapons["jaeger-45"],
					locations: [{ x: 0.473, y: 0.67, area: "crash-site" }],
				},
				{
					...weapons["carbon-57"],
					locations: [{ x: 0.511, y: 0.585, area: "museum-infinitum" }],
				},
			],
		},
		{
			id: "mars",
			title: "Mars",
			image: "/layers/astra-malorum/astra-malorum-mars-layer.webp",
			markers: [
				{
					id: "mars",
					title: "Mars",
					type: "label",
					description: "",
					icon: Option.none(),
					category: "general",
					locations: [{ x: 0.5, y: 0.5 }],
				},
				{
					...sharedMarkers["mister-peeks"],
					locations: [{ x: 0.316, y: 0.521 }],
				},
				{
					...sharedMarkers["ammo-cache"],
					icon: Option.some("/icons/equipment/ammo-cache-bo7.webp"),
					locations: [{ x: 0.531, y: 0.399 }],
				},
				{
					...sharedMarkers["armor-wall-buy"],
					locations: [{ x: 0.317, y: 0.546 }],
				},
				{
					...sharedMarkers.portal,
					locations: [
						{
							x: 0.273,
							y: 0.5,
							title: "Machina Astralis Portal",
							description: "Travel to Machina Astralis",
						},
					],
				},
			],
		},
	],
}
