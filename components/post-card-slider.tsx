"use client"

import { useState, useEffect, useRef, useMemo } from "react"
import Link from "next/link"

interface PostImage {
  id: number
  post_id: number
  image_url: string
  display_order: number
  created_at: Date
}

interface Post {
  id: number
  title: string
  excerpt: string | null
  cover_image: string | null
  images: PostImage[]
}

interface PostCardSliderProps {
  post: Post
}

export function PostCardSlider({ post }: PostCardSliderProps) {
  const [currentImageIndex, setCurrentImageIndex] = useState(0)
  const [isHovering, setIsHovering] = useState(false)
  const [imageAspectRatio, setImageAspectRatio] = useState<number | null>(null)
  const intervalRef = useRef<NodeJS.Timeout | null>(null)
  const [firstImageLoaded, setFirstImageLoaded] = useState(false)

  const allImages = useMemo(
    () => [...(post.cover_image ? [post.cover_image] : []), ...post.images.map((img) => img.image_url)],
    [post.cover_image, post.images],
  )

  // Only enable slider if there are multiple images
  const hasMultipleImages = allImages.length > 1

  useEffect(() => {
    if (allImages.length > 0 && allImages[0] && !firstImageLoaded) {
      const img = document.createElement("img")
      img.onload = () => {
        const ratio = img.naturalWidth / img.naturalHeight
        setImageAspectRatio(ratio)
        setFirstImageLoaded(true)
      }
      img.src = allImages[0]
    }
  }, [allImages, firstImageLoaded])

  useEffect(() => {
    if (isHovering && hasMultipleImages) {
      // Start sliding through images on hover
      intervalRef.current = setInterval(() => {
        setCurrentImageIndex((prev) => (prev + 1) % allImages.length)
      }, 1000) // Change image every 1 second
    } else {
      // Reset to first image when not hovering
      if (intervalRef.current) {
        clearInterval(intervalRef.current)
        intervalRef.current = null
      }
      setCurrentImageIndex(0)
    }

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current)
      }
    }
  }, [isHovering, hasMultipleImages])

  return (
    <Link
      href={`/posts/${post.id}`}
      className="block p-1 sm:p-1.5 lg:p-2"
      onMouseEnter={() => setIsHovering(true)}
      onMouseLeave={() => setIsHovering(false)}
      onTouchStart={() => setIsHovering(true)}
      onTouchEnd={() => setIsHovering(false)}
    >
      <div className="relative overflow-hidden rounded-lg shadow-md hover:shadow-xl transition-shadow">
        {allImages.length > 0 ? (
          <>
            <div
              className="relative w-full"
              style={{
                aspectRatio: imageAspectRatio ? `${imageAspectRatio}` : "16 / 9",
              }}
            >
              {allImages.map((image, index) => (
                <img
                  key={index}
                  src={image || "/placeholder.svg"}
                  alt={`${post.title} - Image ${index + 1}`}
                  className={`w-full h-full object-cover transition-opacity duration-500 ${
                    index === currentImageIndex ? "opacity-100" : "opacity-0 absolute inset-0"
                  }`}
                />
              ))}
            </div>

            {/* Image counter indicator - only show if multiple images */}
            {hasMultipleImages && (
              <div className="absolute top-3 right-3 bg-black/70 text-white text-xs px-2 py-1 rounded-full">
                {currentImageIndex + 1} / {allImages.length}
              </div>
            )}
          </>
        ) : (
          <div className="w-full aspect-video bg-muted flex items-center justify-center">
            <span className="text-muted-foreground">No image</span>
          </div>
        )}

        {/* Overlay with post info */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300">
          <div className="absolute bottom-0 left-0 right-0 p-4 text-white">
            <h3 className="font-bold text-lg mb-1 line-clamp-2">{post.title}</h3>
            {post.excerpt && <p className="text-sm text-white/90 line-clamp-2">{post.excerpt}</p>}
          </div>
        </div>

        {/* Progress indicator dots - only show if multiple images and hovering */}
        {hasMultipleImages && isHovering && (
          <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex gap-1.5">
            {allImages.map((_, index) => (
              <div
                key={index}
                className={`w-1.5 h-1.5 rounded-full transition-all ${
                  index === currentImageIndex ? "bg-white w-4" : "bg-white/50"
                }`}
              />
            ))}
          </div>
        )}
      </div>
    </Link>
  )
}
