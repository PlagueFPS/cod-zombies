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

/** Images that finished loading this session. They are in the browser cache, so they appear without a fade. */
const loadedImages = new Set<string>()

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
	const [loaderGone, setLoaderGone] = useState(false)

	/**
	 * The browser can finish loading the server-rendered image before React attaches `onLoad`, so read
	 * `complete` to find out. Loaded images must skip the loader, which shows through transparent ones.
	 * Only pending images are hidden and faded in, so an image the browser already painted never blinks.
	 * `Image` reattaches this ref on rerenders, so only set the flag. Clearing it would cut the fade short.
	 */
	const imageRef = useCallback(
		(image: HTMLImageElement | null) => {
			if (image?.complete === false && !loadedImages.has(featuredImage)) setIsPending(true)
		},
		[featuredImage],
	)

	const fadesIn = loading === "lazy" && isPending

	return (
		<figure
			className={cn(
				"relative m-0 flex h-full w-full flex-col items-center justify-center",
				containerClassName,
			)}
		>
			{fadesIn && !loaderGone && !imageErrored ? (
				<ImageLoader
					className={cn("border", imageLoaded && "animate-fade-out")}
					onAnimationEnd={() => setLoaderGone(true)}
				/>
			) : null}
			{!imageErrored ? (
				<Image
					{...rest}
					ref={imageRef}
					loading={loading}
					sources={sources}
					variants={variants}
					src={featuredImage}
					onLoad={() => {
						loadedImages.add(featuredImage)
						setImageLoaded(true)
					}}
					onError={() => setImageErrored(true)}
					className={cn(
						"relative flex aspect-video h-full w-full items-center justify-center",
						fadesIn && (imageLoaded ? "animate-fade-in" : "opacity-0"),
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
