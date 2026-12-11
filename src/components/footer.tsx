import { Array as Arr } from "effect"
import Copyright from "@/components/copyright"
import { CustomLink } from "@/components/custom-link"
import { Image } from "@/components/image"
import { LazyContactForm, LazyNewsletter } from "@/components/lazy-footer-widgets"
import { Socials } from "@/components/socials"
import DonateButton from "@/components/ui/donate-button"
import { NAV_ROUTES } from "@/utils/nav-routes"

export function Footer() {
	return (
		<footer className="relative container m-auto border-t px-4 py-10 text-sm">
			{/* Left-aligned at every width: who we are, where to go, then the newsletter. */}
			<div className="grid gap-10 md:grid-cols-[minmax(0,1fr)_minmax(0,0.7fr)_minmax(0,1.3fr)]">
				<div className="flex flex-col items-start gap-4">
					<CustomLink to="/" aria-label="Go to Home Page" className="flex items-center gap-2">
						<Image
							src="/logo.webp"
							width={20}
							height={20}
							alt="Call of Duty: Zombies Guides Logo"
							className="size-5 rounded"
						/>
						<span className="text-xl font-extrabold">
							<span className="text-gradient dark:dark-text-gradient">COD:</span>
							<span className="ml-0.5 text-primary-gradient">ZG</span>
						</span>
					</CustomLink>
					<p className="max-w-xs text-muted-foreground">
						Guides to the quests, relics, enemies and maps of Call of Duty: Zombies.
					</p>
					<Socials />
				</div>
				<nav aria-labelledby="footer-guides" className="flex flex-col gap-3">
					<p id="footer-guides" className="text-[13px] font-medium text-muted-foreground">
						Guides
					</p>
					<ul className="grid grid-cols-2 gap-x-6 gap-y-2 md:grid-cols-1">
						{Arr.map(NAV_ROUTES, route => (
							<li key={route.id}>
								<CustomLink
									to={route.href}
									className="text-foreground/80 transition-colors hover:text-foreground"
								>
									{route.title}
								</CustomLink>
							</li>
						))}
					</ul>
				</nav>
				{/* Phones lead with the newsletter, the footer's one action; wider screens read it last. */}
				<div className="order-first md:order-none">
					<LazyNewsletter />
				</div>
			</div>
			<div className="mt-10 flex flex-col gap-6 border-t pt-6 md:flex-row md:items-start md:justify-between">
				<div className="flex flex-col gap-3">
					<Copyright className="border-none py-0 md:pr-0" />
					<CustomLink
						to="/privacy-policy"
						className="w-fit text-xs text-muted-foreground underline underline-offset-2 hover:text-foreground hover:no-underline"
					>
						Privacy Policy
					</CustomLink>
				</div>
				<div className="flex shrink-0 items-center gap-3">
					<LazyContactForm />
					<DonateButton />
				</div>
			</div>
		</footer>
	)
}
