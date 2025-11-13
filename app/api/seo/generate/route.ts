import { type NextRequest, NextResponse } from "next/server"
import { getSession } from "@/lib/session"
import { generateSEOSuggestions } from "@/lib/seo"

export async function POST(request: NextRequest) {
  try {
    const session = await getSession()
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const body = await request.json()
    const { service, content, coverImage, galleryImages } = body

    if (!service || !content) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 })
    }

    if (service !== "openai" && service !== "gemini") {
      return NextResponse.json({ error: "Invalid service" }, { status: 400 })
    }

    const suggestions = await generateSEOSuggestions(service, content, { coverImage, galleryImages })

    return NextResponse.json(suggestions)
  } catch (error: any) {
    console.error("[v0] SEO generation error:", error)
    return NextResponse.json({ error: error.message || "Failed to generate suggestions" }, { status: 500 })
  }
}
