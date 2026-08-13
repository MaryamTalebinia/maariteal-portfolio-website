import type { MetadataRoute } from "next"
import { getAllPosts } from "@/lib/posts"
import { getSiteUrl } from "@/lib/site-url"

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = getSiteUrl()

  const posts = await getAllPosts()
  const homepageLastModified = posts.reduce<Date | undefined>((latest, post) => {
    if (!latest || post.updated_at > latest) return post.updated_at
    return latest
  }, undefined)

  const postEntries: MetadataRoute.Sitemap = posts.map((post) => ({
    url: `${baseUrl}/posts/${post.id}`,
    lastModified: post.updated_at,
    images: post.cover_image ? [post.cover_image] : undefined,
    alternates: post.seo_language
      ? {
          languages: {
            [post.seo_language]: `${baseUrl}/posts/${post.id}`,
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
  ]
}
