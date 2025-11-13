import { NextResponse } from "next/server"
import { generateContentSuggestions } from "@/lib/content-generator"

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const { service, images, existingContent } = body

    if (!service || (service !== "openai" && service !== "gemini")) {
      return NextResponse.json({ error: "Invalid service specified" }, { status: 400 })
    }

    console.log(`[v0] Generating content suggestions using ${service}...`)
    console.log(`[v0] Images:`, {
      hasCover: !!images?.coverImage,
      galleryCount: images?.galleryImages?.length || 0,
    })
    console.log(`[v0] Existing content:`, existingContent)

    const suggestions = await generateContentSuggestions(service, images, existingContent)

    console.log(`[v0] Successfully generated content suggestions`)

    return NextResponse.json(suggestions)
  } catch (error: any) {
    console.error("[v0] Content generation error:", error.message)
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
