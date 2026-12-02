import { Heart } from "lucide-react"
import { Button } from "@/components/ui/button"

export default function DonateButton() {
	return (
		<Button
			variant={"outline"}
			size={"sm"}
			className="flex items-center gap-2 border-success bg-success/30 hover:bg-success/50"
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
