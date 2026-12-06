import type { MapMarker } from "@/map-configs/markers"
import { Option } from "effect"
import { DivIcon, type LatLng } from "leaflet"
import { useMemo } from "react"
import { Marker as LeafletMarker, useMap } from "react-leaflet"
import { useMapSettings } from "@/contexts/interactive-map-settings"
import { markerIconSize } from "@/map-state/markers"

interface CustomMarkerProps {
	id: string
	marker: MapMarker
	position: LatLng
	children?: React.ReactNode
}

export default function CustomMarker({ id, marker, position, children }: CustomMarkerProps) {
	const { settings } = useMapSettings()
	const map = useMap()

	// Leaflet takes the icon as a DOM node; the map only renders in the browser.
	const icon = useMemo(() => {
		const element = document.createElement("div")

		if (marker.type === "label") {
			element.className =
				"custom-marker flex items-center justify-center whitespace-nowrap text-sm text-white"
			element.innerHTML = `
					<span class="map-label px-2 py-1">${marker.title}</span>
				`
		} else {
			element.id = id
			element.className = "custom-marker flex items-center justify-center"
			const widthAndHeight = markerIconSize(marker, settings.markers.iconSize)

			const iconSrc = Option.getOrElse(
				marker.icon,
				() => `/icons/${marker.category}/${marker.id}.webp`,
			)

			element.innerHTML = `
				<img
					src="${iconSrc}"
					alt="${marker.title}"
					width="${widthAndHeight}"
					height="${widthAndHeight}"
					loading="lazy"
					style="width: ${widthAndHeight}px; height: ${widthAndHeight}px; opacity: ${settings.markers.opacity};"
					class="w-full h-full"
				/>
				`
		}

		return new DivIcon({
			html: element,
			iconSize: [settings.markers.iconSize, settings.markers.iconSize],
			iconAnchor: [settings.markers.iconSize / 2, settings.markers.iconSize / 2],
			popupAnchor: [0, -settings.markers.iconSize / 2],
		})
	}, [marker, id, settings.markers.iconSize, settings.markers.opacity])

	const handleClick = () => {
		map.flyTo(position, map.getZoom(), {
			animate: !settings.general.disableFlyToAnimation,
		})
	}

	return (
		<LeafletMarker
			icon={icon}
			position={position}
			zIndexOffset={marker.type === "label" ? -1000 : 1000}
			eventHandlers={{
				click: handleClick,
			}}
		>
			{children}
		</LeafletMarker>
	)
}
