// The build imports this module in Node to prerender, so it re-exports the server module's whole interface.
import { handler } from "virtual:effect/ui/server"
import { withPrerendered } from "@/server/prerendered"

export { dispose, handler, prerender, prerenderContext } from "virtual:effect/ui/server"

export default { fetch: withPrerendered(handler) }
