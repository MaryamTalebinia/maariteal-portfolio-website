import { getCMS, cmsEnabled } from './cms'

export async function getPublishedBlogPosts() {
  if (!cmsEnabled()) return []
  const payload = await getCMS()
  const { docs } = await payload.find({ collection: 'blog-posts', depth: 0, pagination: false,
    sort: '-createdAt', overrideAccess: false, where: { published: { equals: true } } })
  return docs
}

export async function getPublishedBlogPost(slug: string) {
  if (!cmsEnabled()) return null
  const payload = await getCMS()
  const { docs } = await payload.find({ collection: 'blog-posts', depth: 0, limit: 1,
    overrideAccess: false, where: { and: [{ slug: { equals: slug } }, { published: { equals: true } }] } })
  return docs[0] || null
}
