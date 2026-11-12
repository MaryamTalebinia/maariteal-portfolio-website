// Shared by server rendering, SEO and client-side portfolio links.
export function projectURL(project: { id: number; slug?: string | null; title?: string }) {
  return project.slug ? `/${project.slug}` : `/${slugFromTitle(project.title || 'project')}-${project.id}`
}

export const reservedProjectSlugs = new Set([
  'admin', 'cms', 'api', 'posts', 'blog', 'privacy-policy', 'www', 'opengraph-image',
  'robots', 'sitemap', 'favicon',
])

export function slugFromTitle(title: string) {
  return title.normalize('NFKD').replace(/[\u0300-\u036f]/g, '')
    .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'project'
}
