import { mergeProps } from "@base-ui/react/merge-props"
import { useRender } from "@base-ui/react/use-render"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "cn"
import { Predicate } from "effect"

const badgeVariants = cva(
	"h-5 gap-1 rounded-4xl border px-2 py-0.5 text-xs font-medium transition-colors has-data-[icon=inline-end]:pr-1.5 has-data-[icon=inline-start]:pl-1.5 [&>svg]:size-3! inline-flex items-center justify-center w-fit whitespace-nowrap shrink-0 [&>svg]:pointer-events-none focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px] aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 aria-invalid:border-destructive overflow-hidden group/badge",
	{
		variants: {
			variant: {
				default: "border-transparent bg-primary text-primary-foreground [a]:hover:bg-primary/80",
				secondary:
					"border-transparent bg-secondary text-secondary-foreground [a]:hover:bg-secondary/80",
				destructive:
					"border-transparent bg-destructive/10 [a]:hover:bg-destructive/20 focus-visible:ring-destructive/20 dark:focus-visible:ring-destructive/40 text-destructive dark:bg-destructive/20",
				outline: "border-border text-foreground [a]:hover:bg-muted [a]:hover:text-muted-foreground",
				ghost:
					"border-transparent hover:bg-muted hover:text-muted-foreground dark:hover:bg-muted/50",
				link: "border-transparent text-primary underline-offset-4 hover:underline",
			},
			/** Paints the badge with a tone from `globals.css`; a toned badge ignores `variant`. */
			tone: {
				brand: "badge-brand",
				map: "badge-map",
				"tier-common": "badge-tier-common",
				"tier-uncommon": "badge-tier-uncommon",
				"tier-rare": "badge-tier-rare",
				"tier-epic": "badge-tier-epic",
				"tier-legendary": "badge-tier-legendary",
				"tier-ultra": "badge-tier-ultra",
				"gum-time-based": "badge-gum-time-based",
				"gum-round-based": "badge-gum-round-based",
				"gum-immediate": "badge-gum-immediate",
				"gum-player-activated": "badge-gum-player-activated",
				"threat-low": "badge-threat-low",
				"threat-medium": "badge-threat-medium",
				"threat-high": "badge-threat-high",
				"threat-extreme": "badge-threat-extreme",
				"marker-general": "badge-marker-general",
				"marker-equipment": "badge-marker-equipment",
				"marker-upgrades": "badge-marker-upgrades",
				"marker-objectives": "badge-marker-objectives",
				"marker-transportation": "badge-marker-transportation",
				"marker-intel": "badge-marker-intel",
				"major-augment": "badge-major-augment",
				success: "badge-success",
				info: "badge-info",
			},
		},
		defaultVariants: {
			variant: "default",
		},
	},
)

type BadgeTone = NonNullable<VariantProps<typeof badgeVariants>["tone"]>

function Badge({
	className,
	variant = "default",
	tone,
	render,
	...props
}: useRender.ComponentProps<"span"> & VariantProps<typeof badgeVariants>) {
	return useRender({
		defaultTagName: "span",
		props: mergeProps<"span">(
			{
				className: cn(
					badgeVariants({ className, variant: Predicate.isNullish(tone) ? variant : null, tone }),
				),
			},
			props,
		),
		render,
		state: {
			slot: "badge",
			variant,
		},
	})
}

export { Badge, type BadgeTone, badgeVariants }
