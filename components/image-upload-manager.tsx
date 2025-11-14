"use client"

import type React from "react"

import { useState } from "react"
import { Input } from "@/components/ui/input"
import { X, Plus, GripVertical } from 'lucide-react'
import Image from "next/image"
import { ImageBrowser } from "./image-browser"
import { Button } from "@/components/ui/button"
import { ImageIcon } from 'lucide-react'

interface ImageUploadManagerProps {
  images: string[]
  onChange: (images: string[]) => void
  imageDescriptions?: { [url: string]: string }
  onDescriptionChange?: (url: string, description: string) => void
}

export function ImageUploadManager({ 
  images, 
  onChange,
  imageDescriptions = {},
  onDescriptionChange
}: ImageUploadManagerProps) {
  const [uploading, setUploading] = useState(false)
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null)
  const [editingIndex, setEditingIndex] = useState<number | null>(null)

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files
    if (!files || files.length === 0) return

    setUploading(true)
    try {
      const uploadPromises = Array.from(files).map(async (file) => {
        const formData = new FormData()
        formData.append("file", file)

        const response = await fetch("/api/upload", {
          method: "POST",
          body: formData,
        })

        if (!response.ok) throw new Error("Upload failed")

        const { url } = await response.json()
        return url
      })

      const urls = await Promise.all(uploadPromises)
      onChange([...images, ...urls])
    } catch (error) {
      console.error("Upload error:", error)
      alert("Failed to upload images")
    } finally {
      setUploading(false)
    }
  }

  const handleRemove = (index: number) => {
    onChange(images.filter((_, i) => i !== index))
  }

  const handleDragStart = (index: number) => {
    setDraggedIndex(index)
  }

  const handleDragOver = (e: React.DragEvent, index: number) => {
    e.preventDefault()
    if (draggedIndex === null || draggedIndex === index) return

    const newImages = [...images]
    const draggedImage = newImages[draggedIndex]
    newImages.splice(draggedIndex, 1)
    newImages.splice(index, 0, draggedImage)

    onChange(newImages)
    setDraggedIndex(index)
  }

  const handleDragEnd = () => {
    setDraggedIndex(null)
  }

  return (
    <div className="mt-2 space-y-4">
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
        {images.map((url, index) => (
          <div key={index} className="space-y-2">
            <div
              draggable
              onDragStart={() => handleDragStart(index)}
              onDragOver={(e) => handleDragOver(e, index)}
              onDragEnd={handleDragEnd}
              className={`relative aspect-square rounded-lg overflow-hidden border-2 group cursor-move transition-all ${
                draggedIndex === index ? "opacity-50 scale-95" : "opacity-100"
              }`}
            >
              <div className="absolute top-2 left-2 z-10 bg-black/50 text-white p-1 rounded opacity-0 group-hover:opacity-100 transition-opacity">
                <GripVertical className="w-4 h-4" />
              </div>

              <div className="absolute top-2 right-2 z-10 bg-black/70 text-white text-xs px-2 py-1 rounded">
                {index + 1}
              </div>

              <Image src={url || "/placeholder.svg"} alt={imageDescriptions[url] || `Gallery ${index + 1}`} fill className="object-cover" />

              <button
                type="button"
                onClick={() => handleRemove(index)}
                className="absolute bottom-2 right-2 p-1.5 bg-red-500 text-white rounded-full opacity-0 group-hover:opacity-100 transition-opacity z-10"
              >
                <X className="w-3 h-3" />
              </button>
            </div>

            {onDescriptionChange && (
              <Input
                type="text"
                placeholder="Image description (alt text)"
                value={imageDescriptions[url] || ""}
                onChange={(e) => onDescriptionChange(url, e.target.value)}
                className="text-xs"
              />
            )}
          </div>
        ))}

        <label className="flex flex-col items-center justify-center aspect-square border-2 border-dashed rounded-lg cursor-pointer hover:border-primary transition-colors">
          {uploading ? (
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
          ) : (
            <>
              <Plus className="w-8 h-8 text-muted-foreground mb-2" />
              <span className="text-xs text-muted-foreground">Add Images</span>
            </>
          )}
          <Input
            type="file"
            className="hidden"
            accept="image/*"
            multiple
            onChange={handleFileSelect}
            disabled={uploading}
          />
        </label>
      </div>

      <div className="flex justify-center">
        <ImageBrowser
          onSelect={(url) => onChange([...images, url])}
          trigger={
            <Button type="button" variant="outline" size="sm">
              <ImageIcon className="w-4 h-4 mr-2" />
              Browse Uploaded Images
            </Button>
          }
        />
      </div>
    </div>
  )
}
