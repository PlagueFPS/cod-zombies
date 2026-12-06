declare module "virtual:map-layer-sizes" {
	const sizes: Readonly<
		Record<
			string,
			{
				readonly width: number
				readonly height: number
				readonly sharper?: {
					readonly src: string
					readonly version: string
					readonly width: number
					readonly height: number
				}
			}
		>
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
