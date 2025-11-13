import type { MetadataRoute } from "next"
import { getAllPosts } from "@/lib/posts"

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://maariteal.com"

  // Get all published posts
  const posts = await getAllPosts()

  const postEntries: MetadataRoute.Sitemap = posts.map((post) => ({
    url: `${baseUrl}/posts/${post.id}`,
    lastModified: post.updated_at,
    changeFrequency: "weekly",
    priority: 0.8,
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
      lastModified: new Date(),
      changeFrequency: "daily",
      priority: 1,
    },
    ...postEntries,
  ]
}
