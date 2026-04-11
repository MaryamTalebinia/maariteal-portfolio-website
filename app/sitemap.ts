import type { MetadataRoute } from "next"
import { getAllPosts } from "@/lib/posts"

function getSiteUrl(): string {
  const envUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://maariteal.com"

  if (!/^https?:\/\//i.test(envUrl)) {
    return `https://${envUrl}`
  }

  return envUrl
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = getSiteUrl()

  const posts = await getAllPosts()

  const postEntries: MetadataRoute.Sitemap = posts.map((post) => ({
    url: `${baseUrl}/posts/${post.id}`,
    lastModified: post.updated_at,
    changeFrequency: "weekly",
    priority: 0.8,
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
      lastModified: new Date(),
      changeFrequency: "daily",
      priority: 1,
    },
    ...postEntries,
  ]
}
