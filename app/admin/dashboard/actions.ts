"use server"

import { createPost, updatePost, deletePost } from "@/lib/posts"
import { revalidatePath } from "next/cache"
import { redirect } from "next/navigation"

export async function createPostAction(prevState: any, formData: FormData) {
  try {
    const title = formData.get("title") as string
    const excerpt = formData.get("excerpt") as string
    const content = formData.get("content") as string
    const coverImage = formData.get("coverImage") as string
    const published = formData.get("published") === "on"
    const galleryImagesJson = formData.get("galleryImages") as string
    const images = galleryImagesJson ? JSON.parse(galleryImagesJson) : []

    await createPost({
      title,
      excerpt,
      content,
      coverImage,
      published,
      images,
    })

    revalidatePath("/admin/dashboard")
    revalidatePath("/")
  } catch (error) {
    console.error("[v0] Create post error:", error)
    return { message: "Failed to create post" }
  }

  redirect("/admin/dashboard")
}

export async function updatePostAction(prevState: any, formData: FormData) {
  try {
    const id = Number.parseInt(formData.get("id") as string)
    const title = formData.get("title") as string
    const excerpt = formData.get("excerpt") as string
    const content = formData.get("content") as string
    const coverImage = formData.get("coverImage") as string
    const published = formData.get("published") === "on"
    const galleryImagesJson = formData.get("galleryImages") as string
    const images = galleryImagesJson ? JSON.parse(galleryImagesJson) : []

    await updatePost(id, {
      title,
      excerpt,
      content,
      coverImage,
      published,
      images,
    })

    revalidatePath("/admin/dashboard")
    revalidatePath("/")
    revalidatePath(`/posts/${id}`)
  } catch (error) {
    console.error("[v0] Update post error:", error)
    return { message: "Failed to update post" }
  }

  redirect("/admin/dashboard")
}

export async function deletePostAction(postId: number) {
  try {
    await deletePost(postId)
    revalidatePath("/admin/dashboard")
    return { success: true }
  } catch (error) {
    console.error("[v0] Delete post error:", error)
    return { error: "Failed to delete post" }
  }
}
