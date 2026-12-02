import type { AnimationEventHandler } from "react"
import { cn } from "cn"

interface ImageLoaderProps {
	className?: string
	onAnimationEnd?: AnimationEventHandler<HTMLDivElement>
}

export default function ImageLoader({ className, onAnimationEnd }: ImageLoaderProps) {
	return (
		<div
			className={cn("absolute inset-0 flex items-center justify-center rounded-lg", className)}
			aria-hidden="true"
			onAnimationEnd={onAnimationEnd}
		>
			<div className="size-16 animate-spin rounded-full border-[6px] border-border border-r-transparent" />
		</div>
	)
}
