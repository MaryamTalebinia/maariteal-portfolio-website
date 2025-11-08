"use client"

import { useState, useActionState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Switch } from "@/components/ui/switch"
import { createPostAction, updatePostAction } from "@/app/admin/dashboard/actions"
import { CoverImageSelector } from "@/components/cover-image-selector"
import { ImageUploadManager } from "@/components/image-upload-manager"

interface Post {
  id: number
  title: string
  excerpt: string
  content: string
  cover_image: string | null
  published: boolean
  images?: Array<{
    id: number
    post_id: number
    image_url: string
    display_order: number
    created_at: Date
  }>
}

interface PostFormProps {
  post?: Post
}

export function PostForm({ post }: PostFormProps) {
  const [coverImage, setCoverImage] = useState(post?.cover_image || "")
  const [galleryImages, setGalleryImages] = useState<string[]>(post?.images?.map((img) => img.image_url) || [])
  const [formKey, setFormKey] = useState(0)

  const action = post ? updatePostAction : createPostAction
  const [state, formAction, isPending] = useActionState(action, { message: "" })

  useEffect(() => {
    console.log("[v0] PostForm mounted with post:", post?.id)
    console.log("[v0] Cover image:", post?.cover_image)
    console.log("[v0] Gallery images count:", post?.images?.length)
    console.log(
      "[v0] Gallery image URLs:",
      post?.images?.map((img) => img.image_url),
    )
  }, [post])

  useEffect(() => {
    if (!post) {
      // Only reset for new posts, not when editing
      setCoverImage("")
      setGalleryImages([])
    }
  }, [post])

  useEffect(() => {
    if (state.message && state.message.includes("success") && !post) {
      // Reset form fields after successful creation
      const timer = setTimeout(() => {
        setCoverImage("")
        setGalleryImages([])
        setFormKey((prev) => prev + 1) // Force form remount
      }, 1500)
      return () => clearTimeout(timer)
    }
  }, [state.message, post])

  return (
    <div className="bg-card rounded-lg border p-6">
      {state.message && (
        <div
          className={`mb-6 p-4 rounded-lg ${
            state.message.includes("success") ? "bg-green-50 text-green-800" : "bg-red-50 text-red-800"
          }`}
        >
          {state.message}
        </div>
      )}

      <form key={formKey} action={formAction} className="space-y-6">
        {post && <input type="hidden" name="id" value={post.id} />}
        <input type="hidden" name="coverImage" value={coverImage} />
        <input type="hidden" name="galleryImages" value={JSON.stringify(galleryImages)} />

        <div>
          <Label htmlFor="title">Title</Label>
          <Input id="title" name="title" defaultValue={post?.title} required className="mt-2" />
        </div>

        <div>
          <Label htmlFor="excerpt">Excerpt</Label>
          <Textarea id="excerpt" name="excerpt" defaultValue={post?.excerpt} rows={2} className="mt-2" />
        </div>

        <div>
          <Label htmlFor="content">Content</Label>
          <Textarea id="content" name="content" defaultValue={post?.content} rows={8} required className="mt-2" />
        </div>

        <div>
          <Label>Cover Image</Label>
          <CoverImageSelector value={coverImage} onChange={setCoverImage} />
        </div>

        <div>
          <Label>Gallery Images</Label>
          <ImageUploadManager images={galleryImages} onChange={setGalleryImages} />
        </div>

        <div className="flex items-center gap-3">
          <Switch id="published" name="published" defaultChecked={post?.published} />
          <Label htmlFor="published" className="cursor-pointer">
            Publish immediately
          </Label>
        </div>

        <div className="flex gap-3 pt-4">
          <Button type="submit" disabled={isPending}>
            {isPending ? "Saving..." : post ? "Update Post" : "Create Post"}
          </Button>
          <Button type="button" variant="outline" onClick={() => window.history.back()}>
            Cancel
          </Button>
        </div>
      </form>
    </div>
  )
}
