"use client"

import type React from "react"

import { useState, useEffect } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { ImageIcon, Search, Trash2, AlertCircle } from "lucide-react"
import Image from "next/image"

interface ImageBrowserProps {
  onSelect: (url: string) => void
  trigger?: React.ReactNode
}

interface ImageData {
  url: string
  uploadedAt: string
  inUse: boolean
}

export function ImageBrowser({ onSelect, trigger }: ImageBrowserProps) {
  const [open, setOpen] = useState(false)
  const [images, setImages] = useState<ImageData[]>([])
  const [loading, setLoading] = useState(false)
  const [search, setSearch] = useState("")
  const [deleting, setDeleting] = useState<string | null>(null)

  useEffect(() => {
    if (open) {
      loadImages()
    }
  }, [open])

  const loadImages = async () => {
    setLoading(true)
    try {
      const response = await fetch("/api/images")
      const data = await response.json()
      setImages(data.images || [])
    } catch (error) {
      console.error("Failed to load images:", error)
    } finally {
      setLoading(false)
    }
  }

  const handleSelect = (url: string) => {
    onSelect(url)
    setOpen(false)
  }

  const handleDelete = async (url: string, inUse: boolean) => {
    if (inUse) {
      alert("Cannot delete: This image is currently used in one or more posts")
      return
    }

    if (!confirm("Are you sure you want to delete this image? This action cannot be undone.")) {
      return
    }

    setDeleting(url)
    try {
      const response = await fetch("/api/delete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url }),
      })

      if (!response.ok) {
        const data = await response.json()
        throw new Error(data.error || "Delete failed")
      }

      // Reload images after successful deletion
      await loadImages()
    } catch (error: any) {
      console.error("Delete error:", error)
      alert(error.message || "Failed to delete image")
    } finally {
      setDeleting(null)
    }
  }

  const filteredImages = images.filter((img) => img.url.toLowerCase().includes(search.toLowerCase()))

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger || (
          <Button type="button" variant="outline" size="sm">
            <ImageIcon className="w-4 h-4 mr-2" />
            Browse Images
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Select Image</DialogTitle>
        </DialogHeader>

        <div className="relative mb-4">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="Search images..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-10"
          />
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-12">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
          </div>
        ) : filteredImages.length === 0 ? (
          <div className="text-center py-12 text-muted-foreground">No images found</div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {filteredImages.map((image, index) => (
              <div key={index} className="relative aspect-square rounded-lg overflow-hidden border group">
                {image.inUse && (
                  <div className="absolute top-2 left-2 z-10 bg-green-500 text-white text-xs px-2 py-1 rounded-full flex items-center gap-1">
                    <AlertCircle className="w-3 h-3" />
                    In Use
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => handleSelect(image.url)}
                  className="absolute inset-0 w-full h-full"
                >
                  <Image
                    src={image.url || "/placeholder.svg"}
                    alt={`Image ${index + 1}`}
                    fill
                    className="object-cover"
                  />
                  <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 transition-colors" />
                </button>

                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation()
                    handleDelete(image.url, image.inUse)
                  }}
                  disabled={deleting === image.url || image.inUse}
                  className={`absolute bottom-2 right-2 p-1.5 rounded-full opacity-0 group-hover:opacity-100 transition-opacity z-10 ${
                    image.inUse ? "bg-gray-400 cursor-not-allowed" : "bg-red-500 hover:bg-red-600"
                  } text-white`}
                  title={image.inUse ? "Cannot delete: in use" : "Delete image"}
                >
                  {deleting === image.url ? (
                    <div className="animate-spin rounded-full h-3 w-3 border-b-2 border-white" />
                  ) : (
                    <Trash2 className="w-3 h-3" />
                  )}
                </button>
              </div>
            ))}
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}
