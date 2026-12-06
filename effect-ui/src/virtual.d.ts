declare module "virtual:map-layer-sizes" {
	import type { TileSet } from "./map/tiles"

	const sizes: Readonly<
		Record<string, { readonly width: number; readonly height: number; readonly tiles?: TileSet }>
	>

	export default sizes
}

declare module "virtual:effect/ui/server" {
	import type { Context } from "effect/Context"

	export const handler: (request: Request, context?: Context<never>) => Promise<Response>
	export const dispose: () => Promise<void>
	export const prerender: () => Promise<ReadonlyArray<string>>
	export const prerenderContext: Context<never>
}
