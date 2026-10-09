import { projectURL } from "@/lib/project-url"
import type { MetadataRoute } from "next"
import { getAllPosts } from "@/lib/posts"
import { getPublicCMSPages, pageURL } from "@/lib/cms-pages"
import { getSiteUrl } from "@/lib/site-url"

export const dynamic = 'force-dynamic'

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = getSiteUrl()

  const posts = await getAllPosts()
  const homepageLastModified = posts.reduce<Date | undefined>((latest, post) => {
    if (!latest || post.updated_at > latest) return post.updated_at
    return latest
  }, undefined)

  const postEntries: MetadataRoute.Sitemap = posts.map((post) => ({
    url: `${baseUrl}${projectURL(post)}`,
    lastModified: post.updated_at,
    images: post.cover_image ? [post.cover_image] : undefined,
    alternates: post.seo_language
      ? {
          languages: {
            [post.seo_language]: `${baseUrl}${projectURL(post)}`,
          },
        }
      : undefined,
  }))

  return [
    {
      url: baseUrl,
      lastModified: homepageLastModified,
    },
    ...postEntries,
    ...(await getPublicCMSPages()).map(page => ({ url: `${baseUrl}${pageURL(page)}`, lastModified: new Date(page.updatedAt) })),
  ]
}
