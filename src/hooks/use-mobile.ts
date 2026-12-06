import * as React from "react"

/**
 * Subscribes to a CSS media query.
 *
 * @param query - The media query, e.g. `(hover: hover)`.
 * @param serverValue - What to render on the server and during hydration.
 */
export function useMediaQuery(query: string, serverValue: boolean) {
	const subscribe = React.useCallback(
		(onChange: () => void) => {
			const mql = window.matchMedia(query)
			mql.addEventListener("change", onChange)

			return () => mql.removeEventListener("change", onChange)
		},
		[query],
	)

	return React.useSyncExternalStore(
		subscribe,
		() => window.matchMedia(query).matches,
		() => serverValue,
	)
}

/**
 * Checks if the user is on a mobile device, by checking the viewport width
 * against a provided mobileBreakpoint (default is 768px).
 *
 * @param mobileBreakpoint - The width at which the returned value
 *   switches from false to true.
 *
 * @returns True if the user is currently on a mobile device based on the breakpoint.
 */
export function useIsMobile(mobileBreakpoint: number = 768) {
	return useMediaQuery(`(max-width: ${mobileBreakpoint - 1}px)`, false)
}

/**
 * True when the primary pointer can hover precisely, like a mouse or trackpad.
 * Touch screens of any width, tablets included, get false.
 */
export function useCanHover() {
	return useMediaQuery("(hover: hover) and (pointer: fine)", true)
}
