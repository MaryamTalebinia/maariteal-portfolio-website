import { getYouTubeEmbedUrl } from "@/lib/youtube"

interface YouTubeEmbedProps {
  url: string | null | undefined
  title: string
  className?: string
}

export function YouTubeEmbed({ url, title, className = "" }: YouTubeEmbedProps) {
  const embedUrl = url ? getYouTubeEmbedUrl(url) : null

  if (!embedUrl) return null

  return (
    <div className={`relative aspect-video w-full overflow-hidden bg-black ${className}`}>
      <iframe
        src={embedUrl}
        title={title}
        loading="lazy"
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
        allowFullScreen
        referrerPolicy="strict-origin-when-cross-origin"
        className="h-full w-full"
      />
    </div>
  )
}
