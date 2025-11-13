import { type NextRequest, NextResponse } from "next/server"
import { getSession } from "@/lib/session"
import { updatePostSEO } from "@/lib/seo"

export async function POST(request: NextRequest) {
  try {
    const session = await getSession()
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const body = await request.json()
    const { postId, metaTitle, metaDescription, metaKeywords, language } = body

    if (!postId) {
      return NextResponse.json({ error: "Post ID is required" }, { status: 400 })
    }

    console.log("[v0] Saving SEO data for post:", postId)

    await updatePostSEO(postId, {
      metaTitle: metaTitle || "",
      metaDescription: metaDescription || "",
      metaKeywords: metaKeywords || "",
      language: language || "en",
    })

    console.log("[v0] SEO data saved successfully")

    return NextResponse.json({ success: true })
  } catch (error: any) {
    console.error("[v0] SEO save error:", error)
    return NextResponse.json({ error: error.message || "Failed to save SEO data" }, { status: 500 })
  }
}
