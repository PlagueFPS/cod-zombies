import type { Heading } from "@/components/table-of-contents"
import { Array as Arr, Option, Predicate } from "effect"
import { useEffect, useRef, useState } from "react"
/**
 * @param `headings` - array of headings to observe
 * @param `articleId` - id of the parent wrapper of the headings
 * @returns `activeHeading` - the current heading id of the section within view
 * @returns `currentHeading` - the full heading object of the active heading
 * @returns `progress` - the users current progress on the page
 */

export const useTableOfContents = (headings: Heading[], articleId: string) => {
	const [activeHeading, setActiveHeading] = useState("")
	const [progress, setProgress] = useState(0)
	const articleRef = useRef<HTMLElement | null>(null)

	const currentHeading = Option.getOrUndefined(
		Arr.findFirst(headings, heading => heading.id === activeHeading),
	)

	useEffect(() => {
		articleRef.current = document.getElementById(articleId)
	}, [articleId])

	useEffect(() => {
		// The active heading is the last one above this line. Recomputed on every scroll frame, so
		// scrolling up and anchor jumps that skip sections can't leave a stale heading behind.
		const activationLine = () => window.innerHeight * 0.25
		let frame = 0

		const update = () => {
			frame = 0
			const line = activationLine()

			const active = Arr.reduce(headings, "", (current, heading) => {
				const element = document.getElementById(heading.id)

				return Predicate.isNotNull(element) && element.getBoundingClientRect().top <= line
					? heading.id
					: current
			})

			setActiveHeading(active)

			const article = articleRef.current

			if (Predicate.isNull(article)) return

			const totalHeight = article.scrollHeight - window.innerHeight
			const currentProgress = Math.max(Math.round((window.scrollY / totalHeight) * 100), 0)
			setProgress(Math.min(currentProgress, 100))
		}

		const schedule = () => {
			if (frame === 0) frame = requestAnimationFrame(update)
		}

		update()
		window.addEventListener("scroll", schedule, { passive: true })
		window.addEventListener("resize", schedule)

		return () => {
			cancelAnimationFrame(frame)
			window.removeEventListener("scroll", schedule)
			window.removeEventListener("resize", schedule)
		}
	}, [headings])

	return { activeHeading, currentHeading, progress }
}
