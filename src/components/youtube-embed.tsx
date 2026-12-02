import { ClientOnly } from "@tanstack/react-router"
import "react-lite-youtube-embed/dist/LiteYouTubeEmbed.css"
import LiteYoutubeEmbed from "react-lite-youtube-embed"
import { getYouTubeVideoId } from "@/utils/shared-functions"

interface YouTubeEmbedProps {
	videoLink: string
}

export default function YouTubeEmbed({ videoLink }: YouTubeEmbedProps) {
	const videoId = getYouTubeVideoId(videoLink)

	return (
		<div className="not-typeset">
			<ClientOnly>
				<LiteYoutubeEmbed id={videoId ?? ""} title="Video Guide" lazyLoad />
			</ClientOnly>
		</div>
	)
}
