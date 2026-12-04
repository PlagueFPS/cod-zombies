// HtmlServerVite's build imports this module in Node to prerender, so it re-exports the server module's whole interface.
import { handler } from "virtual:effect/ui/server"

export { dispose, handler, prerender, prerenderContext } from "virtual:effect/ui/server"

export default {
	fetch: (request: Request) => handler(request),
}
