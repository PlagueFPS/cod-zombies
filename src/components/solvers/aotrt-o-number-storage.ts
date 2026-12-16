import { Effect, Option, Queue, Schema, Stream } from "effect"
import { Command } from "effect/ui"
import { decodeAotrtONumberString, O_NUMBERS, type ONumber } from "@/data/solvers/aotrt-o-number"

export const AOTRT_O_NUMBER_STORAGE_KEY = "aotrt-o-number"

const CHANGE_EVENT = "aotrt-o-number-change"

/** An invalid value counts as unset. */
export function readAotrtONumber(): Option.Option<ONumber> {
	if (typeof window === "undefined") return Option.none()

	return Option.fromNullOr(window.sessionStorage.getItem(AOTRT_O_NUMBER_STORAGE_KEY)).pipe(
		Option.flatMap(decodeAotrtONumberString),
	)
}

/** Save the O number and notify other tools on this page. */
export function writeAotrtONumber(oNumber: ONumber) {
	if (typeof window === "undefined") return

	const current = readAotrtONumber()
	window.sessionStorage.setItem(AOTRT_O_NUMBER_STORAGE_KEY, String(oNumber))

	if (!Option.contains(current, oNumber)) {
		window.dispatchEvent(new Event(CHANGE_EVENT))
	}
}

export const SaveAotrtONumber = Command.make(
	"SaveAotrtONumber",
	{ args: { oNumber: Schema.Literals(O_NUMBERS) } },
	({ oNumber }) => Effect.sync(() => writeAotrtONumber(oNumber)),
)

export function subscribeAotrtONumber(onStoreChange: () => void) {
	const onStorage = (event: StorageEvent) => {
		if (event.key !== AOTRT_O_NUMBER_STORAGE_KEY) return
		onStoreChange()
	}

	window.addEventListener(CHANGE_EVENT, onStoreChange)
	window.addEventListener("storage", onStorage)

	return () => {
		window.removeEventListener(CHANGE_EVENT, onStoreChange)
		window.removeEventListener("storage", onStorage)
	}
}

/** The saved O number, first as it is now and then on every change. */
export const aotrtONumberChanges = Stream.callback<Option.Option<ONumber>>(queue =>
	Effect.gen(function* () {
		const send = () => {
			Queue.offerUnsafe(queue, readAotrtONumber())
		}

		yield* Effect.acquireRelease(
			Effect.sync(() => subscribeAotrtONumber(send)),
			unsubscribe => Effect.sync(unsubscribe),
		)
		send()
	}),
)
