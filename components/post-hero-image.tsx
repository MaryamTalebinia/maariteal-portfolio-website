"use client"

import { useState } from "react"
import Image from "next/image"
import { ImageLightbox } from "./image-lightbox"
import { ImageDiagnostics, validateImageUrl } from "@/lib/image-diagnostics"
import { getYouTubeEmbedUrl } from "@/lib/youtube"

interface PostHeroImageProps {
  image: string
  title: string
  allImages: string[]
  youtubeUrl?: string | null
}

export function PostHeroImage({ image, title, allImages, youtubeUrl }: PostHeroImageProps) {
  const [lightboxOpen, setLightboxOpen] = useState(false)
  const [videoOpen, setVideoOpen] = useState(false)
  const [imageLoading, setImageLoading] = useState(true)
  const [imageError, setImageError] = useState(false)
  const [loadStartTime] = useState(Date.now())
  const diagnostics = ImageDiagnostics.getInstance()

  const validation = validateImageUrl(image)
  if (!validation.valid) {
    console.error("[v0] Invalid hero image URL:", validation.error, image)
  }

  const embedUrl = youtubeUrl ? getYouTubeEmbedUrl(youtubeUrl) : null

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

  const handleClick = () => {
    if (imageError) return
    if (embedUrl) {
      setVideoOpen(true)
    } else {
      setLightboxOpen(true)
    }
  }

  return (
    <>
      <div
        className="relative w-full h-[70vh] md:h-[85vh] overflow-hidden cursor-pointer group"
        onClick={handleClick}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault()
            handleClick()
          }
        }}
        aria-label={embedUrl ? "Play video" : "Open full size image"}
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
        <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors duration-300" />

        {/* Play button — always visible when youtube_url is set */}
        {embedUrl && !imageError && (
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="flex items-center justify-center w-20 h-20 rounded-full bg-background/30 backdrop-blur-sm border border-foreground/20 transition-transform duration-300 group-hover:scale-110">
              <svg
                width="28"
                height="28"
                viewBox="0 0 24 24"
                fill="currentColor"
                className="text-foreground ml-1"
                aria-hidden="true"
              >
                <path d="M8 5v14l11-7z" />
              </svg>
            </div>
          </div>
        )}

        {/* "Click to view" hint — only for image posts */}
        {!embedUrl && (
          <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-300">
            <div className="bg-white/20 backdrop-blur-sm px-6 py-3 rounded-full text-white text-sm font-medium">
              Click to view full size
            </div>
          </div>
        )}
      </div>

      {/* Image lightbox (non-video posts) */}
      {lightboxOpen && !imageError && (
        <ImageLightbox
          images={allImages}
          currentIndex={0}
          onClose={() => setLightboxOpen(false)}
          onNavigate={() => {}}
        />
      )}

      {/* YouTube video modal */}
      {videoOpen && embedUrl && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 backdrop-blur-sm"
          onClick={() => setVideoOpen(false)}
        >
          <button
            className="absolute top-5 right-6 text-white/70 hover:text-white text-4xl leading-none font-light transition-colors"
            onClick={() => setVideoOpen(false)}
            aria-label="Close video"
          >
            ×
          </button>
          <div
            className="relative w-full max-w-4xl mx-4"
            style={{ aspectRatio: "16/9" }}
            onClick={(e) => e.stopPropagation()}
          >
            <iframe
              src={embedUrl}
              title={title}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
              className="w-full h-full rounded-lg"
            />
          </div>
        </div>
      )}
    </>
  )
}
