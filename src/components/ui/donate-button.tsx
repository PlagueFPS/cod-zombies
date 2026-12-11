import { cn } from "cn"
import { Heart } from "lucide-react"
import { Button } from "@/components/ui/button"

export default function DonateButton({ className }: { className?: string }) {
	return (
		<Button
			variant={"outline"}
			size={"sm"}
			// The dark: classes override the outline variant's own dark background and border.
			className={cn(
				"flex items-center gap-2 border-donate-border bg-donate text-donate-foreground hover:bg-donate-hover hover:text-donate-foreground dark:border-donate-border dark:bg-donate dark:hover:bg-donate-hover",
				className,
			)}
			nativeButton={false}
			render={
				<a href="https://ko-fi.com/codzombiesguides" target="_blank" rel="noopener noreferrer">
					<Heart className="fill-current text-donate-icon" />
					Support Us
				</a>
			}
		/>
	)
}
