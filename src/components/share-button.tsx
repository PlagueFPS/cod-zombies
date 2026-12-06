import { formatForDisplay, useHotkey } from "@tanstack/react-hotkeys"
import { cn } from "cn"
import { Effect, Fiber, Predicate } from "effect"
import { CheckIcon, Link2Icon, XIcon } from "lucide-react"
import { useEffect, useLayoutEffect, useRef, useState } from "react"
import { Shortcut } from "@/components/shortcut"
import { Button } from "@/components/ui/button"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { copyTextToClipboard } from "@/utils/shared-functions"

interface ShareButtonProps extends React.ComponentProps<"button"> {
	/** The URL to copy to the clipboard */
	url: string
	/** Whether to render only the icon without the button text @default true */
	withText?: boolean
}

const SWAP =
	"transition-[opacity,scale,filter] duration-200 ease-out motion-reduce:transition-opacity"

const SWAP_HIDDEN = "opacity-0 scale-75 blur-[2px] motion-reduce:scale-100 motion-reduce:blur-none"

type CopyStatus = "idle" | "copied" | "failed"

export function ShareButton({ url, withText = true, className, ...props }: ShareButtonProps) {
	// The button is its own feedback: the icon and label swap to show the result, so no toast is needed.
	const [status, setStatus] = useState<CopyStatus>("idle")
	const idleLabel = useRef<HTMLSpanElement>(null)
	const copiedLabel = useRef<HTMLSpanElement>(null)
	const failedLabel = useRef<HTMLSpanElement>(null)
	// The label box hugs the visible label; its width transitions so the icon slides instead of jumping.
	const [labelWidth, setLabelWidth] = useState<number>()

	useLayoutEffect(() => {
		const measure = () => {
			const label = {
				idle: idleLabel.current,
				copied: copiedLabel.current,
				failed: failedLabel.current,
			}[status]

			if (Predicate.isNotNull(label)) setLabelWidth(label.offsetWidth)
		}

		measure()
		void document.fonts.ready.then(measure)
	}, [status])

	const handleCopy = async () => {
		const copied = await copyTextToClipboard(url)
		setStatus(copied ? "copied" : "failed")
	}

	useHotkey("Mod+Shift+C", () => handleCopy(), { requireReset: true, conflictBehavior: "replace" })

	useEffect(() => {
		if (status === "idle") return

		const fiber = Effect.runFork(
			Effect.sleep("3 seconds").pipe(Effect.andThen(Effect.sync(() => setStatus("idle")))),
		)

		return () => {
			Effect.runSync(Fiber.interrupt(fiber))
		}
	}, [status])

	return (
		<>
			{/* The toast used to announce the result; this keeps it audible for screen readers. */}
			<span role="status" className="sr-only">
				{{ idle: "", copied: "URL copied", failed: "Couldn't copy the URL" }[status]}
			</span>
			<Tooltip>
				<TooltipTrigger
					render={<Button variant="ghost" size={withText ? "sm" : "icon"} {...props} />}
					onClick={handleCopy}
					aria-label={`Copy URL. Keyboard shortcut: ${formatForDisplay("Mod+Shift+C")}`}
					className={cn(
						"flex items-center gap-1 pl-0 text-muted-foreground hover:bg-transparent dark:hover:bg-transparent",
						className,
						// Last, so a caller's text color can't override the result state.
						{
							"text-success hover:text-success": status === "copied",
							"text-destructive hover:text-destructive": status === "failed",
						},
					)}
				>
					{/* The icons share one grid cell and crossfade; the blur makes the swap read as one change. */}
					<span className="inline-grid *:[grid-area:1/1]">
						<Link2Icon className={cn("size-4", SWAP, { [SWAP_HIDDEN]: status !== "idle" })} />
						<CheckIcon className={cn("size-4", SWAP, { [SWAP_HIDDEN]: status !== "copied" })} />
						<XIcon className={cn("size-4", SWAP, { [SWAP_HIDDEN]: status !== "failed" })} />
					</span>
					{withText && (
						// Before the first measurement the in-flow "Copy URL" sets the width, so hydration doesn't shift it.
						<span
							className="relative inline-block text-left transition-[width] duration-200 ease-out motion-reduce:transition-none"
							style={{ width: labelWidth }}
						>
							<span
								ref={idleLabel}
								className={cn(SWAP, "inline-block whitespace-nowrap", {
									[SWAP_HIDDEN]: status !== "idle",
								})}
							>
								Copy URL
							</span>
							<span
								ref={copiedLabel}
								className={cn(SWAP, "absolute top-0 left-0 whitespace-nowrap", {
									[SWAP_HIDDEN]: status !== "copied",
								})}
							>
								Copied URL
							</span>
							<span
								ref={failedLabel}
								className={cn(SWAP, "absolute top-0 left-0 whitespace-nowrap", {
									[SWAP_HIDDEN]: status !== "failed",
								})}
							>
								Couldn't copy
							</span>
						</span>
					)}
				</TooltipTrigger>
				<TooltipContent sideOffset={5} className="z-999 flex items-center justify-center gap-1">
					<Shortcut shortcut="Mod+Shift+C" size="sm" variant="ghost" />
					{!withText && <span>Copy URL</span>}
				</TooltipContent>
			</Tooltip>
		</>
	)
}
