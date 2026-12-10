import { cn } from "cn"
import { Heart } from "lucide-react"
import { Button } from "@/components/ui/button"

export default function DonateButton({ className }: { className?: string }) {
	return (
		<Button
			variant={"outline"}
			size={"sm"}
			// The dark: classes override the outline variant's own dark background and border. The border is
			// the fill's own green, a shade stronger, so it frames the tint instead of outlining it in neon.
			className={cn(
				"flex items-center gap-2 border-success/35 bg-success/20 hover:bg-success/30 dark:border-success/35 dark:bg-success/20 dark:hover:bg-success/30",
				className,
			)}
			nativeButton={false}
			render={
				<a href="https://ko-fi.com/codzombiesguides" target="_blank" rel="noopener noreferrer">
					<Heart className="fill-current text-destructive" />
					Support Us
				</a>
			}
		/>
	)
}
