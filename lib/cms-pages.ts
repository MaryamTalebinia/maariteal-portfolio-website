import { cmsEnabled, getCMS } from './cms'
import type { Page } from '@/payload-types'

export function pageURL(page: Page) {
  return page.breadcrumbs?.at(-1)?.url || `/${page.slug}`
}

// Resolve each ancestor through public access rules. A hidden parent hides its subtree.
export async function getCMSPage(segments: string[]) {
  if (!cmsEnabled()) return null
  const payload = await getCMS()
  if (!segments.length) return null
  const projects = await payload.find({ collection: 'cms-projects', depth: 0, limit: 1, overrideAccess: false,
    where: { and: [{ slug: { equals: segments[0] } }, { published: { equals: true } }] } })
  const project = projects.docs[0]
  if (project && segments.length === 1) return null
  let page: Page | undefined
  for (const slug of project ? segments.slice(1) : segments) {
    const parentID = page?.id
    const result = await payload.find({
      collection: 'pages', depth: 0, limit: 1, overrideAccess: false,
      where: { and: [
        { slug: { equals: slug } }, { published: { equals: true } },
        parentID ? { parent: { equals: parentID } } : { parent: { exists: false } },
        !parentID && project ? { project: { equals: project.id } } : { project: { exists: false } },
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
  const projects = await payload.find({ collection: 'cms-projects', depth: 0, pagination: false, overrideAccess: false,
    where: { published: { equals: true } } })
  const publicProjects = new Set(projects.docs.map(project => project.id))
  const pagesByID = new Map(docs.map(page => [page.id, page]))
  return docs.filter(page => {
    const seen = new Set([page.id])
    let parent = page.parent
    let root = page
    while (parent) {
      const id = typeof parent === 'object' ? parent.id : parent
      if (seen.has(id)) return false
      seen.add(id)
      const ancestor = pagesByID.get(id)
      if (!ancestor) return false
      root = ancestor
      parent = ancestor.parent
    }
    const project = typeof root.project === 'object' && root.project ? root.project.id : root.project
    return !project || publicProjects.has(project)
  })
}

export async function getPublicProjectPages(projectID: number) {
  if (!cmsEnabled()) return []
  const payload = await getCMS()
  const project = await payload.find({ collection: 'cms-projects', depth: 0, limit: 1, overrideAccess: false,
    where: { and: [{ id: { equals: projectID } }, { published: { equals: true } }] } })
  if (!project.docs.length) return []
  const { docs } = await payload.find({ collection: 'pages', depth: 0, pagination: false, overrideAccess: false, sort: 'title',
    where: { and: [{ project: { equals: projectID } }, { parent: { exists: false } }, { published: { equals: true } }] } })
  return docs
}
