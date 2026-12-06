import type { Link } from "@/components/breadcrumbs"
import type { MarkerCategory } from "@/map-configs/markers"
import { createFileRoute, notFound } from "@tanstack/react-router"
import { createServerFn } from "@tanstack/react-start"
import { getCookie, setResponseHeader } from "@tanstack/react-start/server"
import { cn } from "cn"
import { Effect, Option, Array as Arr, Predicate } from "effect"
import { CustomSideBarTrigger } from "@/components/custom-sidebar-trigger"
import { InteractiveMap } from "@/components/interactive-map"
import InteractiveMapLoader from "@/components/interactive-map-loader"
import MapSidebar from "@/components/map-sidebar"
import NotFoundContent from "@/components/not-found-content"
import { RemoveScroll } from "@/components/remove-scroll"
import SidebarLoader from "@/components/sidebar-loader"
import { SidebarProvider } from "@/components/ui/sidebar"
import { MapSettingsProvider } from "@/contexts/interactive-map-settings"
import { encodeInteractiveMap, encodeMapConfig, encodeMapConfigLayer } from "@/utils/rsc-wire"
import { capitalize, createSeoTitle } from "@/utils/shared-functions"
import { StandardInteractiveMapSearchParamsSchema } from "@/utils/validation-schemas"

const getSidebarState = createServerFn().handler(async () => {
	const sidebarState = getCookie("sidebar_state")

	setResponseHeader("Cache-Control", "private, max-age=31536000")
	setResponseHeader("Vary", "Cookie")

	return {
		sidebarState:
			Predicate.isNotNullish(sidebarState) && Predicate.isTruthy(sidebarState)
				? sidebarState === "true"
				: true,
	}
})

export const Route = createFileRoute("/maps/$mapId")({
	ssr: "data-only",
	// The map is the whole page: no footer, no margins (see RootLayout).
	staticData: { canvas: true },
	validateSearch: StandardInteractiveMapSearchParamsSchema,
	// Only the layer picks the data. Other search params must not make a filter change wait for it.
	loaderDeps: ({ search }) => ({ layer: search.layer }),
	loader: async ({ params, deps, context }) => {
		const [
			{ getInteractiveMapByKey, getInteractiveMapConfig, getInteractiveMaps },
			{ categoryHandlers },
		] = await Promise.all([import("../data/interactive-map"), import("../map-configs/markers")])

		const metadata = getInteractiveMapByKey(params.mapId).pipe(
			Option.getOrThrowWith(() => notFound()),
		)

		if (metadata.state.valueOrUndefined === "Coming Soon") throw notFound()

		const [config, { sidebarState }] = await Promise.all([
			getInteractiveMapConfig(metadata.id).pipe(Effect.runPromise),
			getSidebarState(),
		])

		const initialGroups: Record<MarkerCategory, Set<string>> = {
			general: new Set(),
			equipment: new Set(),
			intel: new Set(),
			objectives: new Set(),
			transportation: new Set(),
			upgrades: new Set(),
		}

		const groups = Arr.reduce(config.layers, initialGroups, (acc, layer) => {
			Arr.forEach(layer.markers, marker => {
				acc[marker.category].add(categoryHandlers[marker.category](marker))
			})

			return acc
		})

		const currentLayer = Option.match(Option.fromNullishOr(deps.layer), {
			onNone: () => Arr.head(config.layers),
			onSome: layerId => Arr.findFirst(config.layers, layer => layer.id === layerId),
		}).pipe(Option.map(encodeMapConfigLayer), Option.getOrNull)

		if (!(Predicate.isNotNullish(currentLayer) && Predicate.isTruthy(currentLayer)))
			throw notFound()

		return {
			metadata: {
				title: createSeoTitle(`${metadata.title} Interactive Map`),
				description: metadata.description,
				image: metadata.image,
			},
			serverUrl: context.serverUrl,
			config: encodeMapConfig(config),
			currentLayer,
			groups,
			maps: Arr.map(getInteractiveMaps(), encodeInteractiveMap),
			sidebarState,
		}
	},
	head: ({ loaderData, params }) => ({
		meta: [
			{ title: loaderData?.metadata.title },
			{ name: "description", content: loaderData?.metadata.description },
			{ property: "og:title", content: loaderData?.metadata.title },
			{ property: "og:description", content: loaderData?.metadata.description },
			{
				property: "og:url",
				content: `${loaderData?.serverUrl}/maps/${params.mapId}`,
			},
			{ property: "og:image", content: `${loaderData?.serverUrl}${loaderData?.metadata.image}` },
			{ property: "og:image:width", content: "640" },
			{ property: "og:image:height", content: "360" },
			{ property: "og:image:type", content: "image/jpeg" },
			{ property: "twitter:title", content: loaderData?.metadata.title },
			{ property: "twitter:description", content: loaderData?.metadata.description },
			{ property: "twitter:card", content: "summary_large_image" },
			{ property: "twitter:url", content: `${loaderData?.serverUrl}/maps/${params.mapId}` },
			{
				property: "twitter:image",
				content: `${loaderData?.serverUrl}${loaderData?.metadata.image}`,
			},
		],
		links: Predicate.isUndefined(loaderData)
			? []
			: [{ rel: "canonical", href: `${loaderData.serverUrl}/maps/${params.mapId}` }],
	}),
	notFoundComponent: InteractiveMapNotFound,
	pendingComponent: InteractiveMapPending,
	component: InteractiveMapPage,
})

function InteractiveMapPage() {
	const { config, currentLayer, groups, maps, sidebarState } = Route.useLoaderData()

	return (
		<MapSettingsProvider>
			<SidebarProvider defaultOpen={sidebarState} className="relative h-full min-h-0">
				<MapSidebar groups={groups} maps={maps} mapLayers={config.layers} />
				<div className="h-full w-svw">
					<CustomSideBarTrigger className={cn({ "top-18": config.layers.length === 1 })} />
					<RemoveScroll>
						<InteractiveMap currentLayer={currentLayer} />
					</RemoveScroll>
				</div>
			</SidebarProvider>
		</MapSettingsProvider>
	)
}

function InteractiveMapPending() {
	return (
		<div className="flex h-full">
			<SidebarLoader />
			<InteractiveMapLoader />
		</div>
	)
}

function InteractiveMapNotFound() {
	const params = Route.useParams()

	const items: Link[] = [
		{ href: "/maps", title: "Maps" },
		{
			href: "/maps/$mapId",
			title: capitalize(params.mapId),
			params: { mapId: params.mapId },
		},
	]

	return <NotFoundContent items={items} resource="Map" param={params.mapId} />
}
