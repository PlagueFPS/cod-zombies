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
	Sheet,
	SheetClose,
	SheetContent,
	SheetFooter,
	SheetHeader,
	SheetTrigger,
} from "@/components/ui/sheet"
import { NAV_ROUTES } from "@/utils/nav-routes"

export function MobileNav() {
	return (
		<Sheet>
			<SheetTrigger render={<Button size="icon" variant="ghost" aria-label="Toggle Nav" />}>
				<MenuIcon className="size-6 text-muted-foreground" />
			</SheetTrigger>
			<SheetContent showCloseButton={false} className="gap-0">
				{/* The same logo as the header, at the header's height, so opening the menu doesn't jump. */}
				<SheetHeader className="h-16 justify-center border-b px-6 py-0">
					{/* Each close renders as the link itself, so there's one tab stop and no button-in-link nesting. */}
					<SheetClose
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
					</SheetClose>
				</SheetHeader>
				<nav aria-label="Main" className="flex flex-col px-6">
					{Arr.map(NAV_ROUTES, route => (
						<SheetClose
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
						</SheetClose>
					))}
				</nav>
				<SheetFooter className="gap-4 border-t px-6 py-4">
					<div className="grid grid-cols-2 gap-3">
						<LazyFeedbackForm className="w-full" />
						<DonateButton className="w-full" />
					</div>
					<div className="flex items-center justify-between gap-3">
						<Socials />
						<ThemeToggle hotkey={false} className="p-0" />
					</div>
				</SheetFooter>
			</SheetContent>
		</Sheet>
	)
}
