// The build imports this module in Node to prerender, so it re-exports the server module's whole interface.
import { handler } from "virtual:effect/ui/server"

export { dispose, handler, prerender, prerenderContext } from "virtual:effect/ui/server"

export default {
	fetch: (
		request: Request,
		_env: Readonly<Record<string, string>>,
		context: { readonly waitUntil: (work: Promise<unknown>) => void },
	) => {
		const response = handler(request)

		// Page code a reader stops waiting for still has to finish loading, as later requests need it.
		context.waitUntil(response)

		return response
	},
}
