"use client"

import Image from "next/image"
import { Badge } from "@/components/ui/badge"
import { Card } from "@/components/ui/card"
import { YouTubeEmbed } from "@/components/youtube-embed"

interface PostPreviewProps {
  title: string
  excerpt: string
  content: string
  coverImage: string | null
  youtubeUrl?: string | null
  galleryImages: string[]
  published: boolean
}

export function PostPreview({ title, excerpt, content, coverImage, youtubeUrl, galleryImages, published }: PostPreviewProps) {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between p-4 bg-muted/50 rounded-lg">
        <div className="text-sm text-muted-foreground">
          This is how your post will appear to visitors
        </div>
        <Badge variant={published ? "default" : "secondary"}>
          {published ? "Published" : "Draft"}
        </Badge>
      </div>

      <div className="border rounded-lg overflow-hidden bg-background">
        {/* Hero Image */}
        {coverImage && (
          <div className="relative w-full h-[400px] bg-muted">
            <Image
              src={coverImage || "/placeholder.svg"}
              alt={title}
              fill
              className="object-cover"
              priority
            />
            <div className="absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-black/60" />
            <div className="absolute bottom-0 left-0 right-0 p-8">
              <h1 className="text-4xl font-bold text-white mb-2 text-balance">
                {title}
              </h1>
              {excerpt && (
                <p className="text-lg text-white/90 text-balance">
                  {excerpt}
                </p>
              )}
            </div>
          </div>
        )}

        {/* Content Section */}
        <div className="p-8 max-w-4xl mx-auto">
          {!coverImage && (
            <>
              <h1 className="text-4xl font-bold mb-4 text-balance">{title}</h1>
              {excerpt && (
                <p className="text-lg text-muted-foreground mb-6 text-balance">
                  {excerpt}
                </p>
              )}
            </>
          )}

          <div className="prose prose-lg max-w-none">
            <div className="whitespace-pre-wrap">{content}</div>
          </div>

          {youtubeUrl && (
            <div className="mt-12">
              <h2 className="text-2xl font-bold mb-6">Video Showcase</h2>
              <YouTubeEmbed url={youtubeUrl} title={`${title} video showcase`} />
            </div>
          )}

          {/* Gallery Preview */}
          {galleryImages.length > 0 && (
            <div className="mt-12">
              <h2 className="text-2xl font-bold mb-6">Gallery</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {galleryImages.slice(0, 4).map((image, index) => (
                  <Card key={index} className="overflow-hidden">
                    <div className="relative aspect-[4/3]">
                      <Image
                        src={image || "/placeholder.svg"}
                        alt={`Gallery image ${index + 1}`}
                        fill
                        className="object-cover"
                      />
                    </div>
                  </Card>
                ))}
              </div>
              {galleryImages.length > 4 && (
                <p className="text-sm text-muted-foreground mt-4 text-center">
                  + {galleryImages.length - 4} more images
                </p>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
