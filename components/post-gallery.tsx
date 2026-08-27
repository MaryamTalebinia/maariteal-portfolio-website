"use client"

import { useState, useEffect } from "react"
import Image from "next/image"
import { ImageLightbox } from "./image-lightbox"
import { ImageDiagnostics, validateImageUrl } from "@/lib/image-diagnostics"

interface PostImage {
  id: number
  post_id: number
  image_url: string
  alt_text?: string | null
  display_order: number
  created_at: Date
}

interface PostGalleryProps {
  images: PostImage[]
  coverImage?: string | null
}

export function PostGallery({ images, coverImage }: PostGalleryProps) {
  const [lightboxOpen, setLightboxOpen] = useState(false)
  const [currentImageIndex, setCurrentImageIndex] = useState(0)
  const [loadingImages, setLoadingImages] = useState<Record<number, boolean>>(
    images.reduce((acc, _, index) => ({ ...acc, [index]: true }), {}),
  )
  const [errorImages, setErrorImages] = useState<Record<number, boolean>>({})
  const diagnostics = ImageDiagnostics.getInstance()

  useEffect(() => {
    images.forEach((image, index) => {
      const validation = validateImageUrl(image.image_url)
      if (!validation.valid) {
        console.error(`[v0] Invalid gallery image URL at index ${index}:`, validation.error, image.image_url)
        setErrorImages((prev) => ({ ...prev, [index]: true }))
        setLoadingImages((prev) => ({ ...prev, [index]: false }))
      } else {
        diagnostics.startLoading(image.image_url)
      }
    })
  }, [images])

  const allImageUrls = [...(coverImage ? [coverImage] : []), ...images.map((img) => img.image_url)]

  const openLightbox = (index: number) => {
    if (!errorImages[index]) {
      setCurrentImageIndex(coverImage ? index + 1 : index)
      setLightboxOpen(true)
    }
  }

  const handleImageLoad = (index: number, imageUrl: string) => {
    diagnostics.recordSuccess(imageUrl, Date.now())
    setLoadingImages((prev) => ({ ...prev, [index]: false }))
  }

  const handleImageError = (index: number, imageUrl: string) => {
    diagnostics.recordError(imageUrl, "Failed to load gallery image")
    setLoadingImages((prev) => ({ ...prev, [index]: false }))
    setErrorImages((prev) => ({ ...prev, [index]: true }))
  }

  return (
    <>
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
        {images.map((image, index) => (
          <div
            key={image.id || index}
            className={`relative aspect-[4/3] overflow-hidden bg-neutral-200 transition-opacity duration-300 ${
              errorImages[index] ? "cursor-not-allowed" : "cursor-pointer"
            } group`}
            onClick={() => openLightbox(index)}
            role="button"
            tabIndex={errorImages[index] ? -1 : 0}
            onKeyDown={(e) => {
              if ((e.key === "Enter" || e.key === " ") && !errorImages[index]) {
                e.preventDefault()
                openLightbox(index)
              }
            }}
            aria-label={`Open gallery image ${index + 1} of ${images.length}`}
          >
            {loadingImages[index] && !errorImages[index] && (
              <div className="absolute inset-0 z-10 flex items-center justify-center bg-neutral-200">
                <div className="w-8 h-8 border-3 border-primary/20 border-t-primary rounded-full animate-spin" />
              </div>
            )}

            {errorImages[index] ? (
              <div className="absolute inset-0 flex items-center justify-center bg-neutral-200">
                <div className="text-center p-4">
                  <p className="text-sm text-muted-foreground">Image unavailable</p>
                </div>
              </div>
            ) : (
              <Image
                src={image.image_url || "/placeholder.svg"}
                alt={image.alt_text || `Gallery image ${index + 1}`}
                fill
                quality={85}
                sizes="(max-width: 768px) 100vw, (max-width: 1024px) 50vw, 33vw"
                className="object-cover transition-transform duration-500 group-hover:scale-[1.025]"
                loading="lazy"
                onLoad={() => handleImageLoad(index, image.image_url)}
                onError={() => handleImageError(index, image.image_url)}
                unoptimized={image.image_url?.includes("/placeholder.svg")}
              />
            )}

            <div className="absolute inset-0 bg-black/0 transition-colors duration-300 group-hover:bg-black/10" />

            <div className="absolute bottom-3 right-3 bg-black/60 px-2 py-1 text-xs text-white opacity-0 backdrop-blur-sm transition-opacity duration-300 group-hover:opacity-100">
              {index + 1} / {images.length}
            </div>
          </div>
        ))}
      </div>

      {lightboxOpen && (
        <ImageLightbox
          images={allImageUrls}
          currentIndex={currentImageIndex}
          onClose={() => setLightboxOpen(false)}
          onNavigate={setCurrentImageIndex}
        />
      )}
    </>
  )
}
