import { cn } from "cn"
import { Array as Arr } from "effect"
import { getImageVariants } from "@/lib/generate-img-attrs"
import { variantWebPath } from "@/lib/image-variant-paths"

interface CardImageGlowProps {
	/** Source path used by `Image` / featured cards (e.g. `/maps/foo.webp`) */
	src: string
	className?: string
}

/**
 * Dark-mode decorative glow without a second `<img>` download/decode.
 * Uses a CSS background of the small responsive variant only when `.dark` is active.
 * Images without a generated 384px variant (small sources, `/relics`) use the source itself.
 */
export function CardImageGlow({ src, className }: CardImageGlowProps) {
	const hasSmallVariant = Arr.contains(getImageVariants(src)?.widths ?? [], 384)
	const glowSrc = hasSmallVariant ? variantWebPath(src, 384) : src

	return (
		<div
			aria-hidden
			className={cn(
				"pointer-events-none absolute inset-0 z-10 hidden h-full w-full bg-cover bg-center opacity-25 blur-2xl dark:block",
				className,
			)}
			style={{ backgroundImage: `url('${glowSrc}')` }}
		/>
	)
}
