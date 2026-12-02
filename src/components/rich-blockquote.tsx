import { cn } from "cn"
import { Info } from "lucide-react"

interface BlockquoteProps {
	children: React.ReactNode
	className?: string | undefined
}

export function RichBlockquote({ children, className }: BlockquoteProps) {
	return (
		<blockquote
			className={cn(
				"mt-6 rounded-lg border border-brand-border bg-brand-surface p-4 shadow-lg",
				className,
			)}
		>
			<div className="flex items-start text-blockquote-foreground">
				<Info className="mr-2 h-lh w-5 shrink-0 text-brand" />
				<em>{children}</em>
			</div>
		</blockquote>
	)
}
