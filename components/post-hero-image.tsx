"use client"

import { useState } from "react"
import Image from "next/image"
import { ImageLightbox } from "./image-lightbox"

interface PostHeroImageProps {
  image: string
  title: string
  allImages: string[]
}

export function PostHeroImage({ image, title, allImages }: PostHeroImageProps) {
  const [lightboxOpen, setLightboxOpen] = useState(false)

  return (
    <>
      <div
        className="relative w-full h-[70vh] md:h-[85vh] overflow-hidden cursor-pointer group"
        onClick={() => setLightboxOpen(true)}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault()
            setLightboxOpen(true)
          }
        }}
        aria-label="Open full size image"
      >
        {/* Hero image */}
        <Image
          src={image || "/placeholder.svg"}
          alt={title}
          fill
          priority
          quality={90}
          sizes="100vw"
          className="object-cover group-hover:scale-105 transition-transform duration-700"
          placeholder="blur"
          blurDataURL="data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMTAwJSIgaGVpZ2h0PSIxMDAlIiB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciPjxyZWN0IHdpZHRoPSIxMDAlIiBoZWlnaHQ9IjEwMCUiIGZpbGw9IiNlZWUiLz48L3N2Zz4="
        />

        {/* Gradient overlay for better text readability */}
        <div className="absolute inset-0 bg-gradient-to-b from-black/20 via-transparent to-black/40" />

        {/* Hover overlay */}
        <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 transition-colors duration-300" />

        {/* Click hint */}
        <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-300">
          <div className="bg-white/20 backdrop-blur-sm px-6 py-3 rounded-full text-white text-sm font-medium">
            Click to view full size
          </div>
        </div>
      </div>

      {lightboxOpen && (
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
