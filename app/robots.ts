import type { MetadataRoute } from "next"
import { getSiteUrl } from "@/lib/site-url"

export default function robots(): MetadataRoute.Robots {
  const baseUrl = getSiteUrl()

  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/admin", "/api"],
      },
      // Explicitly allow AI search crawlers for AEO visibility
      {
        userAgent: ["GPTBot", "ChatGPT-User", "OAI-SearchBot"],
        allow: "/",
        disallow: ["/admin", "/api"],
      },
      {
        userAgent: ["PerplexityBot", "YouBot", "Applebot"],
        allow: "/",
        disallow: ["/admin", "/api"],
      },
      {
        userAgent: ["Claude-Web", "ClaudeBot"],
        allow: "/",
        disallow: ["/admin", "/api"],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
  }
}
