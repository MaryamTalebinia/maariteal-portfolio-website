"use client"

import { useState } from "react"
import Image from "next/image"
import { ImageLightbox } from "./image-lightbox"
import { ImageDiagnostics, validateImageUrl } from "@/lib/image-diagnostics"

interface PostHeroImageProps {
  image: string
  title: string
  allImages: string[]
}

export function PostHeroImage({ image, title, allImages }: PostHeroImageProps) {
  const [lightboxOpen, setLightboxOpen] = useState(false)
  const [imageLoading, setImageLoading] = useState(true)
  const [imageError, setImageError] = useState(false)
  const [loadStartTime] = useState(Date.now())
  const diagnostics = ImageDiagnostics.getInstance()

  const validation = validateImageUrl(image)
  if (!validation.valid) {
    console.error("[v0] Invalid hero image URL:", validation.error, image)
  }

  const handleImageLoad = () => {
    const loadTime = Date.now() - loadStartTime
    diagnostics.recordSuccess(image, loadTime)
    setImageLoading(false)
  }

  const handleImageError = () => {
    diagnostics.recordError(image, "Failed to load hero image")
    setImageLoading(false)
    setImageError(true)
  }

  return (
    <>
      <div
        className="relative w-full h-[70vh] md:h-[85vh] overflow-hidden cursor-pointer group"
        onClick={() => !imageError && setLightboxOpen(true)}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if ((e.key === "Enter" || e.key === " ") && !imageError) {
            e.preventDefault()
            setLightboxOpen(true)
          }
        }}
        aria-label="Open full size image"
      >
        {imageLoading && !imageError && (
          <div className="absolute inset-0 flex items-center justify-center bg-muted z-10">
            <div className="w-12 h-12 border-4 border-primary/20 border-t-primary rounded-full animate-spin" />
          </div>
        )}

        {imageError ? (
          <div className="absolute inset-0 flex items-center justify-center bg-muted">
            <div className="text-center p-8">
              <p className="text-lg mb-2">Image unavailable</p>
              <p className="text-sm text-muted-foreground">Unable to load hero image</p>
            </div>
          </div>
        ) : (
          <Image
            src={image || "/placeholder.svg"}
            alt={title}
            fill
            priority
            quality={90}
            sizes="100vw"
            className="object-cover group-hover:scale-105 transition-transform duration-700"
            onLoad={handleImageLoad}
            onError={handleImageError}
            unoptimized={image?.includes("/placeholder.svg")}
          />
        )}

        <div className="absolute inset-0 bg-gradient-to-b from-black/20 via-transparent to-black/40" />
        <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 transition-colors duration-300" />

        <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-300">
          <div className="bg-white/20 backdrop-blur-sm px-6 py-3 rounded-full text-white text-sm font-medium">
            Click to view full size
          </div>
        </div>
      </div>

      {lightboxOpen && !imageError && (
        <ImageLightbox
          images={allImages}
          currentIndex={0}
          onClose={() => setLightboxOpen(false)}
          onNavigate={() => {}}
        />
      )}
    </>
  )
}
