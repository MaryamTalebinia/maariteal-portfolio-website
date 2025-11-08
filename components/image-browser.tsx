"use client"

import type React from "react"

import { useState, useEffect } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { ImageIcon, Search } from "lucide-react"
import Image from "next/image"

interface ImageBrowserProps {
  onSelect: (url: string) => void
  trigger?: React.ReactNode
}

export function ImageBrowser({ onSelect, trigger }: ImageBrowserProps) {
  const [open, setOpen] = useState(false)
  const [images, setImages] = useState<{ url: string; uploadedAt: string }[]>([])
  const [loading, setLoading] = useState(false)
  const [search, setSearch] = useState("")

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
              <button
                key={index}
                type="button"
                onClick={() => handleSelect(image.url)}
                className="relative aspect-square rounded-lg overflow-hidden border hover:border-primary transition-colors group"
              >
                <Image src={image.url || "/placeholder.svg"} alt={`Image ${index + 1}`} fill className="object-cover" />
                <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 transition-colors" />
              </button>
            ))}
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}
