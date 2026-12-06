import { Match, Option, Predicate, Schema } from "effect"
import { createContext, useContext, useLayoutEffect, useRef, useState } from "react"
import { THEME_COLOR_OVERRIDE_ID, THEME_COLORS } from "@/utils/constants"

const ThemeSchema = Schema.Literals(["dark", "light", "system"])

type Theme = typeof ThemeSchema.Type

type ThemeProviderProps = {
	children: React.ReactNode
	defaultTheme?: Theme
	storageKey?: string
}

type ThemeProviderState = {
	theme: Theme
	resolvedTheme: "light" | "dark"
	setTheme: (theme: Theme) => void
}

const resolvedFromTheme = Match.type<Theme>().pipe(
	Match.when("dark", () => "dark" as const),
	Match.when("light", () => "light" as const),
	Match.when("system", () => {
		if (typeof window === "undefined") return "light" as const

		return window.matchMedia("(prefers-color-scheme: dark)").matches
			? ("dark" as const)
			: ("light" as const)
	}),
	Match.exhaustive,
)

const ssrResolvedPlaceholder = Match.type<Theme>().pipe(
	Match.when("dark", () => "dark" as const),
	Match.whenOr("light", "system", () => "light" as const),
	Match.exhaustive,
)

function applyThemeToDocument(theme: Theme) {
	const isDark =
		theme === "dark" ||
		(theme === "system" && window.matchMedia("(prefers-color-scheme: dark)").matches)

	const root = document.documentElement
	root.classList.add("theme-switching")
	root.classList.toggle("dark", isDark)
	// Flush styles while transitions are off, then turn them back on.
	void window.getComputedStyle(root).color
	requestAnimationFrame(() => root.classList.remove("theme-switching"))

	const override = document.getElementById(THEME_COLOR_OVERRIDE_ID)

	if (theme === "system") {
		override?.remove()

		return
	}

	const meta = override ?? document.createElement("meta")
	meta.id = THEME_COLOR_OVERRIDE_ID
	meta.setAttribute("name", "theme-color")
	meta.setAttribute("content", isDark ? THEME_COLORS.dark : THEME_COLORS.light)

	if (Predicate.isNull(override)) document.head.prepend(meta)
}

function parseStoredTheme(value: string | null, fallback: Theme): Theme {
	return Schema.decodeUnknownOption(ThemeSchema)(value).pipe(Option.getOrElse(() => fallback))
}

const ThemeProviderContext = createContext<ThemeProviderState | null>(null)

export function ThemeProvider({
	children,
	defaultTheme = "system",
	storageKey = "theme",
}: ThemeProviderProps) {
	const [theme, setThemeState] = useState<Theme>(defaultTheme)

	const [resolvedTheme, setResolvedTheme] = useState<"light" | "dark">(() =>
		ssrResolvedPlaceholder(defaultTheme),
	)

	const isFirstLayout = useRef(true)

	useLayoutEffect(() => {
		const sync = (next: Theme) => {
			applyThemeToDocument(next)
			setResolvedTheme(resolvedFromTheme(next))
		}

		if (isFirstLayout.current) {
			isFirstLayout.current = false
			const stored = parseStoredTheme(localStorage.getItem(storageKey), defaultTheme)
			setThemeState(stored)
			sync(stored)

			return
		}

		sync(theme)
	}, [theme, storageKey, defaultTheme])

	const setTheme = (next: Theme) => {
		if (typeof window !== "undefined") {
			localStorage.setItem(storageKey, next)
		}

		setThemeState(next)
	}

	const value: ThemeProviderState = {
		theme,
		resolvedTheme,
		setTheme,
	}

	return <ThemeProviderContext.Provider value={value}>{children}</ThemeProviderContext.Provider>
}

export const useTheme = () => {
	const context = useContext(ThemeProviderContext)

	if (Predicate.isNullish(context)) throw new Error("useTheme must be used within a ThemeProvider")

	return context
}
