import { list } from "@vercel/blob"
import { NextResponse } from "next/server"

export async function GET() {
  try {
    // List all blobs from Vercel Blob storage
    const { blobs } = await list()

    // Return image URLs
    const images = blobs.map((blob) => ({
      url: blob.url,
      uploadedAt: blob.uploadedAt,
    }))

    return NextResponse.json({ images })
  } catch (error) {
    console.error("[v0] List images error:", error)
    return NextResponse.json({ error: "Failed to list images" }, { status: 500 })
  }
}
