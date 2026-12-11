import { Link } from "@tanstack/react-router"
import { Array as Arr } from "effect"
import { ChevronRightIcon, MenuIcon } from "lucide-react"
import { Image } from "@/components/image"
import { LazyFeedbackForm } from "@/components/lazy-feedback-form"
import { Socials } from "@/components/socials"
import { ThemeToggle } from "@/components/theme-toggle"
import { Button } from "@/components/ui/button"
import DonateButton from "@/components/ui/donate-button"
import {
	Drawer,
	DrawerClose,
	DrawerContent,
	DrawerTitle,
	DrawerTrigger,
} from "@/components/ui/drawer"
import { NAV_ROUTES } from "@/utils/nav-routes"

export function MobileNav() {
	return (
		<Drawer>
			<DrawerTrigger render={<Button size="icon" variant="ghost" aria-label="Toggle Nav" />}>
				<MenuIcon className="size-6 text-muted-foreground" />
			</DrawerTrigger>
			<DrawerContent>
				<DrawerTitle className="sr-only">Menu</DrawerTitle>
				{/* The same logo as the header, at the header's height, so opening the menu doesn't jump. */}
				<div className="flex h-16 shrink-0 flex-col justify-center border-b px-6">
					{/* Each close renders as the link itself, so there's one tab stop and no button-in-link nesting. */}
					<DrawerClose
						nativeButton={false}
						render={
							<Link to="/" aria-label="Go to Home Page" className="flex w-fit items-center gap-2" />
						}
					>
						<Image
							src="/logo.webp"
							width={20}
							height={20}
							alt="Call of Duty: Zombies Guides Logo"
							className="size-5 rounded"
						/>
						<div className="text-xl font-extrabold">
							<span className="text-gradient dark:dark-text-gradient">COD:</span>
							<span className="ml-0.5 text-primary-gradient">ZG</span>
						</div>
					</DrawerClose>
				</div>
				{/* On a short screen, like a phone on its side, the links scroll between the logo and the footer. */}
				<nav
					aria-label="Main"
					className="flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain px-6"
				>
					{Arr.map(NAV_ROUTES, route => (
						<DrawerClose
							nativeButton={false}
							key={route.id}
							render={
								<Link
									to={route.href}
									className="group flex items-center justify-between border-b py-4 text-lg font-medium text-foreground/80 transition-colors hover:text-foreground data-[status=active]:text-primary"
								/>
							}
						>
							{route.title}
							<ChevronRightIcon
								aria-hidden
								className="size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-data-[status=active]:text-primary"
							/>
						</DrawerClose>
					))}
				</nav>
				<div className="flex shrink-0 flex-col gap-4 border-t px-6 py-4">
					<div className="grid grid-cols-2 gap-3">
						<LazyFeedbackForm className="w-full" />
						<DonateButton className="w-full" />
					</div>
					<div className="flex items-center justify-between gap-3">
						<Socials />
						<ThemeToggle hotkey={false} className="p-0" />
					</div>
				</div>
			</DrawerContent>
		</Drawer>
	)
}
