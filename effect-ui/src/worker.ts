// HtmlServerVite's build imports this module in Node to prerender, so it re-exports the server module's whole interface.
import { Option } from "effect"
import { handler } from "virtual:effect/ui/server"
import { oldLayerLink } from "./routes"

export { dispose, handler, prerender, prerenderContext } from "virtual:effect/ui/server"

interface Env {
	/** The built files, prerendered pages included. Dev has no prerendered pages. */
	readonly ASSETS: { readonly fetch: (request: Request) => Promise<Response> }
}

export default {
	// Map pages come here before their prerendered files, because the file match ignores `?layer=`.
	fetch: async (request: Request, env: Env) => {
		const url = new URL(request.url)

		const moved = oldLayerLink(url)

		if (Option.isSome(moved)) return Response.redirect(new URL(moved.value, url), 301)

		if (url.pathname === "/") return handler(request)

		const asset = await env.ASSETS.fetch(request)

		return asset.status === 404 ? handler(request) : asset
	},
}
