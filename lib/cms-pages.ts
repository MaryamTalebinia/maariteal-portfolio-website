import { cmsEnabled, getCMS } from './cms'
import type { Page } from '@/payload-types'

export function pageURL(page: Page) {
  return page.breadcrumbs?.at(-1)?.url || `/${page.slug}`
}

// Resolve each ancestor through public access rules. A hidden parent hides its subtree.
export async function getCMSPage(segments: string[]) {
  if (!cmsEnabled()) return null
  const payload = await getCMS()
  let page: Page | undefined
  for (const slug of segments) {
    const parentID = page?.id
    const result = await payload.find({
      collection: 'pages', depth: 0, limit: 1, overrideAccess: false,
      where: { and: [
        { slug: { equals: slug } }, { published: { equals: true } },
        parentID ? { parent: { equals: parentID } } : { parent: { exists: false } },
      ] },
    })
    page = result.docs[0]
    if (!page) return null
  }
  return page || null
}

export async function getPublicCMSPages() {
  if (!cmsEnabled()) return []
  const payload = await getCMS()
  const { docs } = await payload.find({ collection: 'pages', depth: 0, pagination: false, overrideAccess: false })
  const pagesByID = new Map(docs.map(page => [page.id, page]))
  return docs.filter(page => {
    const seen = new Set([page.id])
    let parent = page.parent
    while (parent) {
      const id = typeof parent === 'object' ? parent.id : parent
      if (seen.has(id)) return false
      seen.add(id)
      const ancestor = pagesByID.get(id)
      if (!ancestor) return false
      parent = ancestor.parent
    }
    return true
  })
}
