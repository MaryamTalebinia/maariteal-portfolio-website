import { list } from "@vercel/blob"
import { NextResponse } from "next/server"
import { getAllImagesInUse } from "@/lib/posts"

export async function GET() {
  try {
    // List all blobs from Vercel Blob storage
    const { blobs } = await list()

    const imagesInUse = await getAllImagesInUse()

    // Return image URLs with usage status
    const images = blobs.map((blob) => ({
      url: blob.url,
      uploadedAt: blob.uploadedAt,
      inUse: imagesInUse.includes(blob.url),
    }))

    return NextResponse.json({ images })
  } catch (error) {
    console.error("[v0] List images error:", error)
    return NextResponse.json({ error: "Failed to list images" }, { status: 500 })
  }
}
