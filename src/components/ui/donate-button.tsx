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
				"flex items-center gap-2 border-success bg-success/30 hover:bg-success/50 dark:border-success dark:bg-success/30 dark:hover:bg-success/50",
				className,
			)}
			nativeButton={false}
			render={
				<a href="https://ko-fi.com/codzombiesguides" target="_blank" rel="noopener noreferrer">
					<Heart className="text-destructive" />
					Support Us
				</a>
			}
		/>
	)
}
