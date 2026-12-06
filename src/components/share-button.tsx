import { formatForDisplay, useHotkey } from "@tanstack/react-hotkeys"
import { cn } from "cn"
import { Array as Arr, Predicate, Record as Rec } from "effect"
import { Link2Icon } from "lucide-react"
import { useLayoutEffect, useRef, useState } from "react"
import {
	COPY_SWAP,
	COPY_SWAP_HIDDEN,
	type CopyStatus,
	CopyStatusIcon,
	useCopyStatus,
} from "@/components/copy-feedback"
import { Shortcut } from "@/components/shortcut"
import { Button } from "@/components/ui/button"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"

interface ShareButtonProps extends React.ComponentProps<"button"> {
	/** The URL to copy to the clipboard */
	url: string
	/** Whether to render only the icon without the button text @default true */
	withText?: boolean
}

const LABELS: Record<CopyStatus, string> = {
	idle: "Copy URL",
	copied: "Copied URL",
	failed: "Couldn't copy",
}

export function ShareButton({ url, withText = true, className, ...props }: ShareButtonProps) {
	// The button is its own feedback: the icon and label swap to show the result, so no toast is needed.
	const { status, copy, announcement } = useCopyStatus({
		copied: "URL copied",
		failed: "Couldn't copy the URL",
	})

	const labels = useRef<Partial<Record<CopyStatus, HTMLSpanElement | null>>>({})
	// The label box hugs the visible label; its width transitions so the icon slides instead of jumping.
	const [labelWidth, setLabelWidth] = useState<number>()

	useLayoutEffect(() => {
		let current = true

		const measure = () => {
			const label = labels.current[status]

			if (current && Predicate.isNotNullish(label)) setLabelWidth(label.offsetWidth)
		}

		measure()
		void document.fonts.ready.then(measure)

		return () => {
			current = false
		}
	}, [status])

	const handleCopy = () => copy(url)

	useHotkey("Mod+Shift+C", () => handleCopy(), { requireReset: true, conflictBehavior: "replace" })

	return (
		<>
			{/* The toast used to announce the result; this keeps it audible for screen readers. */}
			<span role="status" className="sr-only">
				{announcement}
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
					<CopyStatusIcon status={status} icon={Link2Icon} className="size-4" />
					{withText && (
						// Before the first measurement the in-flow "Copy URL" sets the width, so hydration doesn't shift it.
						<span
							className="relative inline-block text-left transition-[width] duration-200 ease-out motion-reduce:transition-none"
							style={{ width: labelWidth }}
						>
							{Arr.map(Rec.toEntries(LABELS), ([key, label]) => (
								<span
									key={key}
									ref={el => {
										labels.current[key] = el
									}}
									aria-hidden={status !== key}
									className={cn(
										COPY_SWAP,
										"whitespace-nowrap",
										key === "idle" ? "inline-block" : "absolute top-0 left-0",
										{ [COPY_SWAP_HIDDEN]: status !== key },
									)}
								>
									{label}
								</span>
							))}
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
