import { del } from "@vercel/blob"
import { NextResponse } from "next/server"
import { isImageInUse } from "@/lib/posts"

export async function POST(request: Request) {
  try {
    const { url } = await request.json()

    if (!url) {
      return NextResponse.json({ error: "No URL provided" }, { status: 400 })
    }

    const inUse = await isImageInUse(url)

    if (inUse) {
      return NextResponse.json({ error: "Cannot delete image: still in use by one or more posts" }, { status: 400 })
    }

    // Delete from Vercel Blob
    await del(url)

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("[v0] Delete error:", error)
    return NextResponse.json({ error: "Delete failed" }, { status: 500 })
  }
}
