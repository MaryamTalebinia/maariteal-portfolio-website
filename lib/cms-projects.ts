import type { CmsProject, CmsMedia } from '@/payload-types'
import type { Post, PostImage } from './posts'
import { getCMS } from './cms'
import { richTextToText } from './cms-content'

function mediaURL(media: number | CmsMedia | null | undefined) {
  return media && typeof media === 'object' ? media.url : null
}

export function projectToPost(project: CmsProject): Post & { images: PostImage[] } {
  const created = new Date(project.legacyCreatedAt || project.createdAt)
  return {
    id: project.id,
    slug: project.slug,
    title: project.title,
    excerpt: project.excerpt || null,
    content: richTextToText(project.content),
    rich_content: typeof project.content === 'object' ? project.content : undefined,
    cover_image: mediaURL(project.cover) || project.cover_image || null,
    cover_alt: typeof project.cover === 'object' ? project.cover?.alt : null,
    youtube_url: project.youtube_url,
    published: Boolean(project.published),
    display_order: project.display_order,
    meta_title: project.meta_title,
    meta_description: project.meta_description,
    meta_keywords: project.meta_keywords,
    seo_language: project.seo_language || 'en',
    created_at: created,
    updated_at: new Date(project.legacyUpdatedAt || project.updatedAt),
    images: (project.images || []).flatMap((image, index) => {
      const url = mediaURL(image.image) || image.image_url
      if (!url) return []
      const media = typeof image.image === 'object' ? image.image : null
      return [{ id: index + 1, post_id: project.id, image_url: url,
        alt_text: image.alt_text || media?.alt || null, display_order: index, created_at: created }]
    }),
  }
}

export async function getCMSProjects() {
  const payload = await getCMS()
  const { docs } = await payload.find({
    collection: 'cms-projects', depth: 1, pagination: false,
    sort: ['display_order', '-createdAt'], overrideAccess: false,
    where: { published: { equals: true } },
  })
  return docs.map(projectToPost)
}

export async function getCMSProject(id: number) {
  const payload = await getCMS()
  const { docs } = await payload.find({
    collection: 'cms-projects', depth: 1, limit: 1, overrideAccess: false,
    where: { and: [{ id: { equals: id } }, { published: { equals: true } }] },
  })
  return docs[0] ? projectToPost(docs[0]) : null
}

export async function getCMSProjectBySlug(slug: string) {
  const payload = await getCMS()
  const { docs } = await payload.find({
    collection: 'cms-projects', depth: 1, limit: 1, overrideAccess: false,
    where: { and: [{ slug: { equals: slug } }, { published: { equals: true } }] },
  })
  return docs[0] ? projectToPost(docs[0]) : null
}
