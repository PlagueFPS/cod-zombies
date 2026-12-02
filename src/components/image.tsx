import type { ImageVariantMetadata } from "@/lib/image-variant-paths"
import { Array as Arr, Predicate } from "effect"
import {
	forwardRef,
	useCallback,
	useEffect,
	useRef,
	type ImgHTMLAttributes,
	type ReactEventHandler,
	type RefObject,
	type SyntheticEvent,
} from "react"
import ReactDOM from "react-dom"
import { useMergeRef } from "@/hooks/use-merge-ref"
import { generateImgAttrs } from "@/lib/generate-img-attrs"

export interface ImageProps extends Omit<
	ImgHTMLAttributes<HTMLImageElement>,
	"onLoad" | "onError" | "src" | "alt"
> {
	/** The source URL of the image (internal path or external URL)
	 *
	 * @example "/path/to/image.jpg"
	 * @example "https://example.com/image.jpg"
	 */
	src: string
	/**
	 * The alt text used to describe the image for accessibility.
	 *
	 * For decorative images, use an empty string.
	 */
	alt: string
	/** The width of the image */
	width: number
	/** The height of the image  */
	height: number
	/**
	 * Define the sizes of the image at different breakpoints.
	 * Used by the browser to choose the most appropriate size from the generated `srcset`.
	 * If not provided, the browser assumes the image will fill the viewport width (`100vw`).
	 * @default "100vw"
	 */
	sizes?: string
	/** Responsive variants of `src`. Looked up by `src` when not provided. */
	variants?: ImageVariantMetadata | undefined
	/** Alternate sources selected by the browser's media queries. */
	sources?: readonly { media?: string; srcSet: string }[] | undefined
	/** The callback function to call when the image is loaded */
	onLoad?: ReactEventHandler<HTMLImageElement>
	/** The callback function to call when the image fails to load */
	onError?: ReactEventHandler<HTMLImageElement>
	/** The source set of the image */
	srcSet?: string
	/**
	 * Whether to preload the image.
	 * @default false
	 */
	preload?: boolean
	/**
	 * Controls when the image should start loading.
	 * @default "lazy"
	 */
	loading?: "lazy" | "eager"
	/**
	 * The hint to the browser indicating if it should wait for the image
	 * to be decoded before presenting other content updates or not.
	 * @default "async"
	 */
	decoding?: "sync" | "async" | "auto"
}

type ImgElementWithDataProp = HTMLImageElement & {
	"data-loaded-src": string | undefined
}

const LOADED_SRC_ATTR = "data-loaded-src"

function createSyntheticLoadEvent(img: HTMLImageElement): SyntheticEvent<HTMLImageElement> {
	const event = new Event("load")
	Object.defineProperty(event, "target", { writable: false, value: img })
	let prevented = false
	let stopped = false

	// SAFETY: this object implements the SyntheticEvent methods `onLoad` handlers use.
	return {
		nativeEvent: event,
		currentTarget: img,
		target: img,
		bubbles: event.bubbles,
		cancelable: event.cancelable,
		defaultPrevented: event.defaultPrevented,
		eventPhase: event.eventPhase,
		isTrusted: event.isTrusted,
		timeStamp: event.timeStamp,
		type: event.type,
		isDefaultPrevented() {
			return prevented
		},
		isPropagationStopped() {
			return stopped
		},
		preventDefault() {
			prevented = true
			event.preventDefault()
		},
		stopPropagation() {
			stopped = true
			event.stopPropagation()
		},
		persist() {},
	} as SyntheticEvent<HTMLImageElement>
}

function handleLoading(
	img: ImgElementWithDataProp,
	onLoadRef: RefObject<ReactEventHandler<HTMLImageElement> | undefined>,
) {
	const src = img?.src

	if (!(Predicate.isNotNullish(img) && Predicate.isTruthy(img)) || img[LOADED_SRC_ATTR] === src)
		return

	img[LOADED_SRC_ATTR] = src
	const p = Predicate.hasProperty(img, "decode") ? img.decode() : Promise.resolve()
	void p
		.catch(() => {})
		.then(() => {
			if (
				!(Predicate.isNotNullish(img.parentElement) && Predicate.isTruthy(img.parentElement)) &&
				!img.isConnected
			) {
				return
			}

			if (Predicate.isNotNullish(onLoadRef.current) && Predicate.isTruthy(onLoadRef.current)) {
				const event = createSyntheticLoadEvent(img)
				onLoadRef.current(event)
			}
		})
}

/**
 * The `Image` component used to optimize images.
 *
 * Heavily inspired by the [Next.js Image Component](https://nextjs.org/docs/app/api-reference/components/image).
 */
export const Image = forwardRef<HTMLImageElement | null, ImageProps>(
	(
		{
			src,
			height,
			width,
			decoding = "async",
			className,
			style,
			sizes,
			sources,
			variants,
			preload,
			crossOrigin,
			referrerPolicy,
			fetchPriority,
			onLoad,
			onError,
			loading = "lazy",
			...props
		},
		forwardedRef,
	) => {
		const onLoadRef = useRef(onLoad)

		const ownRef = useCallback(
			(img: ImgElementWithDataProp | null) => {
				if (!(Predicate.isNotNullish(img) && Predicate.isTruthy(img))) return

				if (Predicate.isNotNullish(onError) && Predicate.isTruthy(onError)) {
					img.src = src
				}

				if (process.env.NODE_ENV !== "production") {
					if (!(Predicate.isNotNullish(src) && Predicate.isTruthy(src))) {
						console.error(`Image is missing required "src" property:`, img)
					}

					if (Predicate.isNull(img.getAttribute("alt"))) {
						console.error(
							`Image "${src}" is missing required "alt" property. Please add Alt Text to describe the image for screen readers and search engines.`,
						)
					}
				}

				if (img.complete && img.naturalWidth > 0) {
					handleLoading(img, onLoadRef)
				}
			},
			[src, onLoadRef, onError],
		)

		useEffect(() => {
			onLoadRef.current = onLoad
		}, [onLoad])

		const ref = useMergeRef(forwardedRef, ownRef)
		const imgAttrs = generateImgAttrs(src, sizes, variants)

		if (Predicate.isNotNullish(preload) && Predicate.isTruthy(preload)) {
			ReactDOM.preload(imgAttrs.src, {
				as: "image",
				imageSrcSet: imgAttrs.srcSet,
				imageSizes: imgAttrs.sizes,
				crossOrigin,
				referrerPolicy,
				fetchPriority,
			})
		}

		const image = (
			<img
				{...props}
				loading={loading}
				width={width}
				height={height}
				decoding={decoding}
				className={className}
				style={style}
				sizes={imgAttrs.sizes}
				srcSet={imgAttrs.srcSet}
				src={imgAttrs.src}
				fetchPriority={fetchPriority}
				ref={ref}
				onLoad={event => {
					// SAFETY: img `onLoad` currentTarget is the image element that may carry the loaded-src flag.
					const img = event.currentTarget as ImgElementWithDataProp
					handleLoading(img, onLoadRef)
				}}
				onError={onError}
			/>
		)

		return Predicate.isNotNullish(sources) && Predicate.isTruthy(sources) ? (
			<picture className="contents">
				{Arr.map(sources, source => (
					<source key={source.media ?? source.srcSet} {...source} />
				))}
				{image}
			</picture>
		) : (
			image
		)
	},
)
