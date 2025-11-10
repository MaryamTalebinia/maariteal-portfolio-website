"use client"

import type React from "react"
import { useState } from "react"
import { Input } from "@/components/ui/input"
import { X, ImageIcon, Info } from "lucide-react"
import Image from "next/image"
import { ImageBrowser } from "./image-browser"

interface CoverImageSelectorProps {
  value: string
  onChange: (url: string) => void
}

export function CoverImageSelector({ value, onChange }: CoverImageSelectorProps) {
  const [uploading, setUploading] = useState(false)
  const [imageDimensions, setImageDimensions] = useState<{ width: number; height: number } | null>(null)

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    const img = new window.Image()
    const objectUrl = URL.createObjectURL(file)
    img.onload = () => {
      setImageDimensions({ width: img.width, height: img.height })
      URL.revokeObjectURL(objectUrl)
    }
    img.src = objectUrl

    setUploading(true)
    try {
      const formData = new FormData()
      formData.append("file", file)

      const response = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      })

      if (!response.ok) throw new Error("Upload failed")

      const { url } = await response.json()
      onChange(url)
    } catch (error) {
      console.error("Upload error:", error)
      alert("Failed to upload image")
    } finally {
      setUploading(false)
    }
  }

  const handleRemove = () => {
    onChange("")
    setImageDimensions(null)
  }

  const getAspectRatio = () => {
    if (!imageDimensions) return null
    const ratio = imageDimensions.width / imageDimensions.height
    if (Math.abs(ratio - 1) < 0.1) return "Square (1:1)"
    if (Math.abs(ratio - 4 / 5) < 0.1) return "Portrait (4:5)"
    if (Math.abs(ratio - 16 / 9) < 0.1) return "Landscape (16:9)"
    return `Custom (${imageDimensions.width}×${imageDimensions.height})`
  }

  return (
    <div className="mt-2">
      {value ? (
        <div className="space-y-2">
          <div className="relative w-full aspect-video rounded-lg overflow-hidden border">
            <Image
              src={value || "/placeholder.svg"}
              alt="Cover"
              fill
              className="object-cover"
              onLoad={(e) => {
                const img = e.target as HTMLImageElement
                setImageDimensions({ width: img.naturalWidth, height: img.naturalHeight })
              }}
            />
            <button
              type="button"
              onClick={handleRemove}
              className="absolute top-2 right-2 p-2 bg-red-500 text-white rounded-full hover:bg-red-600 transition-colors shadow-lg"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          {imageDimensions && (
            <div className="flex items-center gap-2 text-sm text-muted-foreground bg-muted/50 px-3 py-2 rounded">
              <Info className="w-4 h-4" />
              <span>{getAspectRatio()}</span>
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-2">
          <label className="flex flex-col items-center justify-center w-full h-48 border-2 border-dashed rounded-lg cursor-pointer hover:border-primary transition-colors">
            <div className="flex flex-col items-center justify-center pt-5 pb-6">
              {uploading ? (
                <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-primary" />
              ) : (
                <>
                  <ImageIcon className="w-10 h-10 mb-3 text-muted-foreground" />
                  <p className="mb-2 text-sm text-muted-foreground">
                    <span className="font-semibold">Click to upload</span> cover image
                  </p>
                  <p className="text-xs text-muted-foreground">PNG, JPG or WEBP</p>
                  <p className="text-xs text-muted-foreground mt-2">Recommended: 16:9, 4:5, or square (1:1)</p>
                </>
              )}
            </div>
            <Input type="file" className="hidden" accept="image/*" onChange={handleFileSelect} disabled={uploading} />
          </label>
          <div className="flex justify-center">
            <ImageBrowser onSelect={onChange} />
          </div>
        </div>
      )}
    </div>
  )
}
