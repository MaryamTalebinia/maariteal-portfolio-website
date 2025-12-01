import { NextResponse } from "next/server"
import { generateContentSuggestions } from "@/lib/content-generator"
import { generateSEOSuggestions } from "@/lib/seo"

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const { service, images, existingContent, existingSEO, generateBoth } = body

    if (!service || (service !== "openai" && service !== "gemini")) {
      return NextResponse.json({ error: "Invalid service specified" }, { status: 400 })
    }

    if (images) {
      if (images.coverImage && typeof images.coverImage !== "string") {
        return NextResponse.json({ error: "Invalid cover image: must be a string URL" }, { status: 400 })
      }

      if (images.galleryImages && !Array.isArray(images.galleryImages)) {
        return NextResponse.json({ error: "Invalid gallery images: must be an array" }, { status: 400 })
      }

      if (images.galleryImages) {
        const invalidGalleryImages = images.galleryImages.filter((url: any) => typeof url !== "string")
        if (invalidGalleryImages.length > 0) {
          return NextResponse.json({ error: "Invalid gallery images: all must be string URLs" }, { status: 400 })
        }
      }
    }

    console.log(
      `[v0] Generating ${generateBoth ? "unified content and SEO" : "content"} suggestions using ${service}...`,
    )
    console.log(`[v0] Images:`, {
      hasCover: !!images?.coverImage,
      coverImageUrl: images?.coverImage?.substring(0, 50) + "...",
      galleryCount: images?.galleryImages?.length || 0,
    })

    if (generateBoth) {
      console.log(`[v0] Generating both content and SEO suggestions...`)

      const contentForSEO = {
        title: existingContent?.title || "",
        excerpt: existingContent?.excerpt || "",
        content: existingContent?.content || "",
      }

      const imagesForSEO = {
        coverImage: images?.coverImage,
        galleryImages: images?.galleryImages || [],
      }

      console.log(`[v0] Content for SEO:`, contentForSEO)
      console.log(`[v0] Images for SEO:`, imagesForSEO)

      const [contentSuggestions, seoSuggestions] = await Promise.all([
        generateContentSuggestions(service, images, existingContent),
        generateSEOSuggestions(service, contentForSEO, imagesForSEO),
      ])

      const unifiedSuggestions = {
        ...contentSuggestions,
        ...seoSuggestions,
        seoScore: seoSuggestions.contentScore || 70,
      }

      console.log(`[v0] Successfully generated unified suggestions`)
      return NextResponse.json(unifiedSuggestions)
    }

    const suggestions = await generateContentSuggestions(service, images, existingContent)
    console.log(`[v0] Successfully generated content suggestions`)
    return NextResponse.json(suggestions)
  } catch (error: any) {
    console.error("[v0] Content generation error:", error.message)
    return NextResponse.json({ error: error.message || "Unknown error" }, { status: 500 })
  }
}
