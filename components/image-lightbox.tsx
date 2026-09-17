"use client"

import { useEffect, useState } from "react"
import Image from "next/image"
import { X, ChevronLeft, ChevronRight } from "lucide-react"
import { Button } from "./ui/button"
import { ImageDiagnostics, validateImageUrl } from "@/lib/image-diagnostics"

interface ImageLightboxProps {
  images: string[]
  imageAlts?: Record<string, string>
  currentIndex: number
  onClose: () => void
  onNavigate: (index: number) => void
}

export function ImageLightbox({ images, imageAlts = {}, currentIndex, onClose, onNavigate }: ImageLightboxProps) {
  const [imageLoading, setImageLoading] = useState(true)
  const [imageError, setImageError] = useState(false)
  const [loadStartTime, setLoadStartTime] = useState(Date.now())
  const diagnostics = ImageDiagnostics.getInstance()

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose()
      if (e.key === "ArrowLeft") handlePrevious()
      if (e.key === "ArrowRight") handleNext()
    }

    document.addEventListener("keydown", handleKeyDown)
    document.body.style.overflow = "hidden"

    return () => {
      document.removeEventListener("keydown", handleKeyDown)
      document.body.style.overflow = "unset"
    }
  }, [currentIndex])

  useEffect(() => {
    setImageLoading(true)
    setImageError(false)
    setLoadStartTime(Date.now())

    const currentImage = images[currentIndex]
    const validation = validateImageUrl(currentImage)

    if (!validation.valid) {
      console.error("[v0] Invalid image URL in lightbox:", validation.error, currentImage)
      setImageError(true)
      setImageLoading(false)
      diagnostics.recordError(currentImage, validation.error || "Invalid URL")
      return
    }

    diagnostics.startLoading(currentImage)
  }, [currentIndex, images])

  const handlePrevious = () => {
    onNavigate(currentIndex > 0 ? currentIndex - 1 : images.length - 1)
  }

  const handleNext = () => {
    onNavigate(currentIndex < images.length - 1 ? currentIndex + 1 : 0)
  }

  const handleImageLoad = () => {
    const loadTime = Date.now() - loadStartTime
    diagnostics.recordSuccess(images[currentIndex], loadTime)
    setImageLoading(false)
  }

  const handleImageError = () => {
    const errorMsg = "Failed to load image from source"
    diagnostics.recordError(images[currentIndex], errorMsg)
    setImageLoading(false)
    setImageError(true)
  }

  const currentImageUrl = images[currentIndex] || "/placeholder.svg"

  return (
    <div
      className="fixed inset-0 z-50 bg-black/95 backdrop-blur-sm flex items-center justify-center animate-in fade-in duration-200"
      onClick={onClose}
    >
      <Button
        variant="ghost"
        size="icon"
        className="absolute top-6 right-6 text-white hover:bg-white/20 z-10"
        onClick={onClose}
        aria-label="Close lightbox"
      >
        <X className="w-6 h-6" />
      </Button>

      <div className="absolute top-6 left-1/2 -translate-x-1/2 text-white text-sm font-medium bg-white/10 backdrop-blur-sm px-4 py-2 rounded-full">
        {currentIndex + 1} / {images.length}
      </div>

      {images.length > 1 && (
        <>
          <Button
            variant="ghost"
            size="icon"
            className="absolute left-6 text-white hover:bg-white/20 w-12 h-12"
            onClick={(e) => {
              e.stopPropagation()
              handlePrevious()
            }}
            aria-label="Previous image"
          >
            <ChevronLeft className="w-8 h-8" />
          </Button>

          <Button
            variant="ghost"
            size="icon"
            className="absolute right-6 text-white hover:bg-white/20 w-12 h-12"
            onClick={(e) => {
              e.stopPropagation()
              handleNext()
            }}
            aria-label="Next image"
          >
            <ChevronRight className="w-8 h-8" />
          </Button>
        </>
      )}

      <div
        className="relative max-w-[90vw] max-h-[90vh] w-full h-full flex items-center justify-center"
        onClick={(e) => e.stopPropagation()}
      >
        {imageLoading && !imageError && (
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="w-16 h-16 border-4 border-white/20 border-t-white rounded-full animate-spin" />
          </div>
        )}

        {imageError ? (
          <div className="text-white text-center p-8 bg-white/10 backdrop-blur-sm rounded-lg max-w-md">
            <p className="text-lg mb-2">Failed to load image</p>
            <p className="text-sm text-white/70 mb-4">Please try again or select another image</p>
            <code className="text-xs bg-black/30 px-2 py-1 rounded block break-all">{currentImageUrl}</code>
          </div>
        ) : (
          <Image
            src={currentImageUrl || "/placeholder.svg"}
            alt={imageAlts[currentImageUrl] || `Image ${currentIndex + 1}`}
            fill
            quality={95}
            sizes="90vw"
            className="object-contain animate-in fade-in zoom-in-95 duration-300"
            priority
            onLoad={handleImageLoad}
            onError={handleImageError}
            unoptimized={currentImageUrl.includes("/placeholder.svg")}
          />
        )}
      </div>
    </div>
  )
}
