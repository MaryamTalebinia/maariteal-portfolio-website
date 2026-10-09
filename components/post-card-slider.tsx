"use client"
import { projectURL } from "@/lib/project-url"


import { useState, useEffect, useRef, useMemo } from "react"
import Link from "next/link"
import Image from "next/image"
import { getYouTubeThumbnail } from "@/lib/youtube"

interface PostImage {
  id: number
  post_id: number
  image_url: string
  display_order: number
  created_at: Date
}

interface Post {
  id: number
  slug?: string | null
  title: string
  excerpt: string | null
  cover_image: string | null
  youtube_url?: string | null
  images: PostImage[]
}

interface PostCardSliderProps {
  post: Post
}

export function PostCardSlider({ post }: PostCardSliderProps) {
  const [currentImageIndex, setCurrentImageIndex] = useState(0)
  const [isHovering, setIsHovering] = useState(false)
  const intervalRef = useRef<NodeJS.Timeout | null>(null)

  const allImages = useMemo(() => {
    const ytThumb = post.youtube_url ? getYouTubeThumbnail(post.youtube_url) : null
    return [
      ...(post.cover_image ? [post.cover_image] : ytThumb ? [ytThumb] : []),
      ...post.images.map((img) => img.image_url),
    ]
  }, [post.cover_image, post.youtube_url, post.images])

  const hasMultipleImages = allImages.length > 1

  useEffect(() => {
    if (isHovering && hasMultipleImages) {
      intervalRef.current = setInterval(() => {
        setCurrentImageIndex((prev) => (prev + 1) % allImages.length)
      }, 1000)
    } else {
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
  }, [isHovering, hasMultipleImages, allImages.length])

  return (
    <Link
      href={projectURL(post)}
      className="group block rounded-[1.7rem] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-background"
      onMouseEnter={() => setIsHovering(true)}
      onMouseLeave={() => setIsHovering(false)}
      onTouchStart={() => setIsHovering(true)}
      onTouchEnd={() => setIsHovering(false)}
      aria-label={`View project: ${post.title}`}
    >
      <div className="relative overflow-hidden rounded-[1.7rem] border border-white/10 bg-white/[0.045] shadow-[0_18px_70px_rgba(0,0,0,0.24)] transition-all duration-500 group-hover:-translate-y-1 group-hover:border-primary/45 group-hover:shadow-[0_30px_95px_rgba(255,106,31,0.12)]">
        {allImages.length > 0 ? (
          <>
            <div className="relative w-full aspect-[4/5]">
              {allImages.map((image, index) => (
                <Image
                  key={index}
                  src={image || "/placeholder.svg"}
                  alt={index === 0 ? post.title : `${post.title} - view ${index + 1}`}
                  fill
                  sizes="(max-width: 640px) 100vw, (max-width: 1280px) 50vw, 33vw"
                  className={`object-cover transition-all duration-700 group-hover:scale-[1.055] ${
                    index === currentImageIndex ? "opacity-100" : "opacity-0"
                  }`}
                  priority={index === 0}
                  loading={index === 0 ? "eager" : "lazy"}
                />
              ))}
            </div>

            {post.youtube_url && (
              <div className="absolute top-3 left-3 flex items-center gap-1 font-mono text-[0.55rem] tracking-wider bg-black/72 backdrop-blur-md text-warm-cream border border-white/10 px-2 py-0.5 rounded-full">
                <svg width="8" height="8" viewBox="0 0 8 8" fill="currentColor" aria-hidden="true">
                  <path d="M1 1l6 3-6 3z" />
                </svg>
                Video
              </div>
            )}

            {hasMultipleImages && (
              <div
                className="absolute top-3 right-3 font-mono text-[0.55rem] tracking-wider bg-black/72 backdrop-blur-md text-warm-cream border border-white/10 px-2 py-0.5 rounded-full"
                aria-live="polite"
                aria-atomic="true"
              >
                <span className="sr-only">Image </span>
                {currentImageIndex + 1}
                <span className="text-muted-foreground" aria-hidden="true">/</span>
                <span className="sr-only"> of </span>
                {allImages.length}
              </div>
            )}
          </>
        ) : (
          <div className="w-full aspect-[4/5] bg-muted flex items-center justify-center">
            <span className="text-xs font-mono text-muted-foreground tracking-wider">No image</span>
          </div>
        )}

        {/* Hover overlay */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/94 via-black/52 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-400">
          <div className="absolute bottom-0 left-0 right-0 p-5">
            <div className="mb-3 h-1 w-10 rounded-full bg-primary transition-all duration-500 group-hover:w-16" />
            <h3 className="font-display font-light text-xl leading-tight text-foreground mb-1.5 line-clamp-2">
              {post.title}
            </h3>
            {post.excerpt && (
              <p className="text-[0.65rem] font-mono text-muted-foreground line-clamp-2 leading-relaxed tracking-wide">
                {post.excerpt}
              </p>
            )}
          </div>
        </div>

        {/* Image progress indicators */}
        {hasMultipleImages && isHovering && (
          <div
            className="absolute bottom-4 left-1/2 -translate-x-1/2 flex gap-1.5 items-center"
            role="status"
            aria-label="Image progress"
          >
            {allImages.map((_, index) => (
              <div
                key={index}
                className={`h-px rounded-full transition-all duration-300 ${
                  index === currentImageIndex ? "bg-primary w-5" : "bg-foreground/25 w-2"
                }`}
                aria-current={index === currentImageIndex ? "true" : "false"}
              />
            ))}
          </div>
        )}
      </div>
    </Link>
  )
}
