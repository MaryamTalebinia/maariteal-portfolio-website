import reviewedImageAlts from "./reviewed-image-alts.json"

const reviewed: Record<string, string> = reviewedImageAlts

type ImageAltProject = {
  title: string
  cover_image?: string | null
  cover_alt?: string | null
  images: { image_url: string; alt_text?: string | null }[]
}

/** Keep descriptions attached to URLs, not slide positions or duplicate covers. */
export function resolveImageAlt(project: ImageAltProject, src: string): string {
  return project.images.find((image) => image.image_url === src && image.alt_text?.trim())?.alt_text?.trim()
    || (project.cover_image === src ? project.cover_alt?.trim() : null)
    || reviewed[src]
    || `${project.title} — artwork`
}
