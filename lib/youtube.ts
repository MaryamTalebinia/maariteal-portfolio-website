export function extractYouTubeId(url: string): string | null {
  if (!url) return null

  try {
    const parsed = new URL(url)
    const host = parsed.hostname.replace(/^www\./, "")

    if (host === "youtu.be") {
      return parsed.pathname.split("/").filter(Boolean)[0]?.slice(0, 11) || null
    }

    if (host === "youtube.com" || host === "youtube-nocookie.com" || host === "m.youtube.com") {
      const watchId = parsed.searchParams.get("v")
      if (watchId) return watchId.slice(0, 11)

      const parts = parsed.pathname.split("/").filter(Boolean)
      const embedIndex = parts.findIndex((part) => ["embed", "shorts", "live"].includes(part))
      if (embedIndex >= 0) return parts[embedIndex + 1]?.slice(0, 11) || null
    }
  } catch {
    const match = url.match(/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/|live\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/)
    return match ? match[1] : null
  }

  return null
}

export function getYouTubeThumbnail(url: string): string | null {
  const id = extractYouTubeId(url)
  return id ? `https://img.youtube.com/vi/${id}/hqdefault.jpg` : null
}

export function getYouTubeEmbedUrl(url: string): string | null {
  const id = extractYouTubeId(url)
  return id ? `https://www.youtube-nocookie.com/embed/${id}?rel=0&modestbranding=1` : null
}
