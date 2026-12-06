import { useHotkey } from "@tanstack/react-hotkeys"
import { cn } from "cn"
import { Predicate } from "effect"
import { Moon, Sun } from "lucide-react"
import { Shortcut } from "@/components/shortcut"
import { Button } from "@/components/ui/button"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { useTheme } from "@/contexts/theme-provider"

interface ThemeToggleProps {
	className?: string
	/** Off for a second copy (the mobile menu), so T doesn't toggle twice. @default true */
	hotkey?: boolean
}

export function ThemeToggle({ className, hotkey = true }: ThemeToggleProps) {
	const { resolvedTheme, setTheme } = useTheme()

	const handleThemeToggle = () => {
		const flip = () => {
			if (resolvedTheme === "light") setTheme("dark")
			else setTheme("light")
		}

		if (!Predicate.hasProperty(document, "startViewTransition")) {
			return flip()
		}

		document.startViewTransition(flip)
	}

	useHotkey("T", () => handleThemeToggle(), { requireReset: true, enabled: hotkey })

	return (
		<div className={cn("flex w-fit p-0.5", className)}>
			<Tooltip>
				<TooltipTrigger
					render={<Button variant="outline" size="icon" type="button" />}
					onClick={handleThemeToggle}
					aria-label="Toggle Theme; keyboard shortcut is T"
					className="size-8 cursor-pointer"
				>
					{resolvedTheme === "dark" ? <Sun className="size-4" /> : <Moon className="size-4" />}
				</TooltipTrigger>
				<TooltipContent sideOffset={5} className="flex items-center justify-center gap-2">
					<Shortcut shortcut="T" size="sm" variant="outline" />
					<span>Toggle Theme</span>
				</TooltipContent>
			</Tooltip>
		</div>
	)
}
