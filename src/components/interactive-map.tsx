import "leaflet/dist/leaflet.css"
import "@/styles/leaflet-overrides.css"
import type { Location, MapMarker, MarkerCategory } from "@/map-configs/markers"
import { Option, Array as Arr, Predicate } from "effect"
import { CRS, LatLng, LatLngBounds, type LeafletMouseEvent, type PointTuple } from "leaflet"
import { RotateCcw, ZoomIn, ZoomOut } from "lucide-react"
import { useEffect, useMemo, useState } from "react"
import { ImageOverlay, MapContainer, Popup, useMap, useMapEvents } from "react-leaflet"
import CustomMarker from "@/components/custom-marker"
import MapSettingsPanel from "@/components/map-settings-panel"
import { MarkerCategoryTag } from "@/components/marker-category"
import { TooltipBanner, TooltipCard, TooltipHeading, TooltipText } from "@/components/tooltip-card"
import { Button } from "@/components/ui/button"
import { ButtonGroup } from "@/components/ui/button-group"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { useMapSettings } from "@/contexts/interactive-map-settings"
import { useMapSearch } from "@/hooks/use-map-search"
import { classTable } from "@/lib/class-table"
import { generateMarkerKey } from "@/map-configs/markers"
import {
	imageBounds,
	imageCenter,
	initialCenter,
	toMapPoint,
	toRelativePosition,
	type ImageDimensions,
} from "@/map-state/geometry"
import { markerFilterId } from "@/map-state/markers"
import { IN_DEVELOPMENT } from "@/utils/constants"
import { decodeMapConfigLayer, type EncodedMapConfigLayer } from "@/utils/rsc-wire"

interface MapController {
	imageDimensions: Option.Option<ImageDimensions>
}

interface InteractiveMapProps {
	currentLayer: EncodedMapConfigLayer
}

export function InteractiveMap({ currentLayer }: InteractiveMapProps) {
	const { isIncluded } = useMapSearch()
	const { settings } = useMapSettings()

	const [imageDimensions, setImageDimensions] = useState<Option.Option<ImageDimensions>>(
		Option.none(),
	)

	const layer = useMemo(() => decodeMapConfigLayer(currentLayer), [currentLayer])

	useEffect(() => {
		const img = new Image()
		img.crossOrigin = "anonymous"
		img.onload = () => {
			setImageDimensions(
				Option.some({
					width: img.naturalWidth,
					height: img.naturalHeight,
				}),
			)
		}

		img.onerror = () => {
			console.error(`Failed to load map:`, layer.image)
		}

		img.src = layer.image
	}, [layer.image])

	const convertToLeafletCoords = (location: Location): LatLng => {
		const { lat, lng } = toMapPoint(location, imageDimensions)

		return new LatLng(lat, lng)
	}

	return (
		<MapContainer
			key={`${layer.id}-${settings.popups.disableAnimations}-${settings.general.disableZoomAnimation}`}
			center={initialCenter(imageDimensions)}
			zoom={0}
			minZoom={-2}
			maxZoom={3}
			crs={CRS.Simple}
			style={{ height: "100%", width: "100%" }}
			zoomControl={false}
			attributionControl={false}
			className="bg-accent! dark:bg-accent/10!"
			fadeAnimation={!settings.popups.disableAnimations}
			zoomAnimation={!settings.general.disableZoomAnimation}
			markerZoomAnimation={!settings.general.disableZoomAnimation}
		>
			<MapController imageDimensions={imageDimensions} />
			{Option.isSome(imageDimensions) && (
				<ImageOverlay
					key={currentLayer.id}
					url={currentLayer.image}
					bounds={new LatLngBounds(imageBounds(imageDimensions))}
				/>
			)}
			{Option.isSome(imageDimensions) &&
				Arr.map(layer.markers, marker => {
					if (!isIncluded(markerFilterId(marker))) return null

					return Arr.map(marker.locations, location => (
						<CustomMarker
							key={generateMarkerKey(currentLayer.id, marker.id, location)}
							id={generateMarkerKey(currentLayer.id, marker.id, location)}
							marker={marker}
							position={convertToLeafletCoords(location)}
						>
							{marker.type !== "label" ? <CustomPopup marker={marker} location={location} /> : null}
						</CustomMarker>
					))
				})}
		</MapContainer>
	)
}

function MapController({ imageDimensions }: MapController) {
	const map = useMap()

	const logClickCoordinates =
		(imageDimensions: Option.Option<ImageDimensions>) => (e: LeafletMouseEvent) => {
			if (
				!IN_DEVELOPMENT ||
				!(Predicate.isNotNullish(e.latlng) && Predicate.isTruthy(e.latlng)) ||
				Option.isNone(imageDimensions)
			)
				return

			const { x, y } = toRelativePosition(e.latlng, imageDimensions.value)
			console.log(`Clicked coordinates: x: ${x.toFixed(3)}, y: ${y.toFixed(3)}`)
		}

	useMapEvents({
		click: logClickCoordinates(imageDimensions),
	})

	if (Option.isSome(imageDimensions)) {
		map.setView(imageCenter(imageDimensions.value), 0, { animate: false })
	}

	const controls = [
		{ label: "Zoom In", Icon: ZoomIn, onClick: () => map.zoomIn() },
		{ label: "Zoom Out", Icon: ZoomOut, onClick: () => map.zoomOut() },
		{
			label: "Reset Zoom",
			Icon: RotateCcw,
			onClick: () => {
				if (Option.isSome(imageDimensions)) map.setView(imageCenter(imageDimensions.value), 0)
			},
		},
	]

	return (
		<ButtonGroup
			orientation="vertical"
			className="absolute top-8 right-4 z-1000 w-10 rounded-md bg-background md:w-fit lg:right-8"
		>
			{Arr.map(controls, ({ label, Icon, onClick }) => (
				<Tooltip key={label}>
					<TooltipTrigger
						render={<Button variant="outline" size="icon-lg" />}
						onClick={onClick}
						aria-label={label}
						className="w-full"
					>
						<Icon className="size-4" />
					</TooltipTrigger>
					<TooltipContent side="left" sideOffset={5} className="z-999">
						{label}
					</TooltipContent>
				</Tooltip>
			))}
			<MapSettingsPanel />
		</ButtonGroup>
	)
}

/** The glow behind a popup's image, in its category's color. */
const markerGlow = classTable({
	general: "from-marker-general/25",
	equipment: "from-marker-equipment/25",
	upgrades: "from-marker-upgrades/25",
	objectives: "from-marker-objectives/25",
	transportation: "from-marker-transportation/25",
	intel: "from-marker-intel/25",
} satisfies Record<MarkerCategory, string>)

/**
 * When the map doesn't fly to a clicked marker, Leaflet pans its popup into view: clear of the
 * sidebar button at the top left and the map controls at the right edge.
 */
const popupPanPaddingTopLeft: PointTuple = [8, 48]

const popupPanPaddingBottomRight: PointTuple = [80, 8]

/**
 * A marker's popup, built like a guide tooltip: the icon on a banner with a glow in the
 * category's color, then the category tag, title and description. leaflet-overrides.css
 * restyles Leaflet's popup elements around it.
 */
function CustomPopup({ marker, location }: { marker: MapMarker; location: Location }) {
	return (
		<Popup
			autoPanPaddingTopLeft={popupPanPaddingTopLeft}
			autoPanPaddingBottomRight={popupPanPaddingBottomRight}
		>
			<TooltipCard>
				{Option.match(marker.icon, {
					onNone: () => null,
					onSome: icon => (
						<TooltipBanner image={icon} alt={marker.title} glow={markerGlow[marker.category]} />
					),
				})}
				<TooltipHeading
					title={location.title || marker.title}
					eyebrow={<MarkerCategoryTag category={marker.category} className="self-start" />}
				/>
				<TooltipText>{location.description || marker.description}</TooltipText>
			</TooltipCard>
		</Popup>
	)
}
