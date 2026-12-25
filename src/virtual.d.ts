declare module "virtual:effect/ui/server" {
	import type { Context } from "effect/Context"

	export const handler: (request: Request, context?: Context<never>) => Promise<Response>
	export const dispose: () => Promise<void>
	export const prerender: () => Promise<ReadonlyArray<string>>
	export const prerenderContext: Context<never>
}

/** A guide, compiled by `tools/vite/guides.ts`. */
declare module "*.md" {
	import type { Guide } from "@/guides/guide"

	const guide: Guide
	export default guide
}

/** The built files each module that loads on demand needs, from `tools/vite/code-files.ts`. */
declare module "virtual:code-files" {
	const files: Readonly<Record<string, ReadonlyArray<string>>>
	export default files
}
