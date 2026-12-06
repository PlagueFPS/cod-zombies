import type { LucideIcon } from "lucide-react"
import { cn } from "cn"
import { Effect, Fiber } from "effect"
import { CheckIcon, XIcon } from "lucide-react"
import { useEffect, useState } from "react"
import { copyTextToClipboard } from "@/utils/shared-functions"

export type CopyStatus = "idle" | "copied" | "failed"

export const COPY_SWAP =
	"transition-[opacity,scale,filter] duration-200 ease-out motion-reduce:transition-opacity"

export const COPY_SWAP_HIDDEN =
	"opacity-0 scale-75 blur-[2px] motion-reduce:scale-100 motion-reduce:blur-none"

/**
 * Copy state for a button that is its own feedback: it shows the result for 3 seconds instead of a toast.
 * `announcement` goes in a `role="status"` element so screen readers hear the result too.
 */
export function useCopyStatus(messages: Record<Exclude<CopyStatus, "idle">, string>) {
	// An object, so a repeat copy is a new value and restarts the 3-second reset.
	const [result, setResult] = useState<{ status: CopyStatus }>({ status: "idle" })

	const copy = async (text: string) => {
		const copied = await copyTextToClipboard(text)

		setResult({ status: copied ? "copied" : "failed" })
	}

	useEffect(() => {
		if (result.status === "idle") return

		const fiber = Effect.runFork(
			Effect.sleep("3 seconds").pipe(
				Effect.andThen(Effect.sync(() => setResult({ status: "idle" }))),
			),
		)

		return () => {
			Effect.runSync(Fiber.interrupt(fiber))
		}
	}, [result])

	const { status } = result

	return { status, copy, announcement: status === "idle" ? "" : messages[status] }
}

/** The idle icon, a check and an X share one grid cell and crossfade; the blur makes the swap read as one change. */
export function CopyStatusIcon({
	status,
	icon: IdleIcon,
	className,
}: {
	status: CopyStatus
	icon: LucideIcon
	className: string
}) {
	return (
		<span className="inline-grid *:[grid-area:1/1]">
			<IdleIcon className={cn(className, COPY_SWAP, { [COPY_SWAP_HIDDEN]: status !== "idle" })} />
			<CheckIcon
				className={cn(className, COPY_SWAP, { [COPY_SWAP_HIDDEN]: status !== "copied" })}
			/>
			<XIcon className={cn(className, COPY_SWAP, { [COPY_SWAP_HIDDEN]: status !== "failed" })} />
		</span>
	)
}
