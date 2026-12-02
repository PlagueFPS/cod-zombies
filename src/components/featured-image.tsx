import type { ImagePaths } from "@/types/generated/image-paths.gen"
import { cn } from "cn"
import { Predicate } from "effect"
import { useCallback, useState } from "react"
import { Image, type ImageProps } from "@/components/image"
import ImageLoader from "@/components/image-loader"
import { useImageState } from "@/hooks/use-image-state"

export interface FeaturedImageProps extends Omit<ImageProps, "src"> {
	/** The featured image source url */
	featuredImage: ImagePaths
	/** Optional description to display as a caption below the image */
	description?: string | undefined
	/** Classes to apply to the figure element containing the image */
	containerClassName?: string | undefined
}

export function FeaturedImage({
	featuredImage,
	description,
	className,
	containerClassName,
	loading = "lazy",
	sources,
	variants,
	...rest
}: FeaturedImageProps) {
	const { imageLoaded, imageErrored, setImageLoaded, setImageErrored } = useImageState()
	const [isPending, setIsPending] = useState(false)

	/**
	 * The browser can finish loading the server-rendered image before React attaches `onLoad`, so read
	 * `complete` to find out. Loaded images must skip the loader, which shows through transparent ones.
	 */
	const imageRef = useCallback((image: HTMLImageElement | null) => {
		setIsPending(image?.complete === false)
	}, [])

	return (
		<figure
			className={cn(
				"relative m-0 flex h-full w-full flex-col items-center justify-center",
				containerClassName,
			)}
		>
			{loading === "lazy" && isPending && !imageLoaded && !imageErrored ? (
				<ImageLoader className="border" />
			) : null}
			{!imageErrored ? (
				<Image
					{...rest}
					ref={imageRef}
					loading={loading}
					sources={sources}
					variants={variants}
					src={featuredImage}
					onLoad={() => setImageLoaded(true)}
					onError={() => setImageErrored(true)}
					className={cn(
						"relative flex aspect-video h-full w-full items-center justify-center",
						className,
					)}
				/>
			) : null}
			{imageErrored ? (
				<Image
					{...rest}
					src="/article-img-placeholder.jpg"
					alt=""
					className={cn("flex aspect-video h-auto w-full items-center justify-center", className)}
				/>
			) : null}
			{Predicate.isNotNullish(description) && Predicate.isTruthy(description) ? (
				<figcaption className="mt-2 mb-4 flex w-auto items-center justify-center px-4 font-medium italic xl:px-8">
					{description}
				</figcaption>
			) : null}
		</figure>
	)
}
