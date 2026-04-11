"use server"

import { createPost, updatePost, deletePost, batchUpdatePostOrder, duplicatePost, updatePostOrder } from "@/lib/posts"
import { revalidatePath } from "next/cache"
import { redirect } from "next/navigation"

export async function createPostAction(prevState: any, formData: FormData) {
  console.log("[v0] Creating new post...")

  try {
    const title = formData.get("title") as string
    const excerpt = formData.get("excerpt") as string
    const content = formData.get("content") as string
    const coverImage = formData.get("coverImage") as string
    const published = formData.get("published") === "on"
    const galleryImagesJson = formData.get("galleryImages") as string
    const images = galleryImagesJson ? JSON.parse(galleryImagesJson) : []

    const imageDescriptionsJson = formData.get("imageDescriptions") as string
    const imageDescriptions = imageDescriptionsJson ? JSON.parse(imageDescriptionsJson) : {}

    const youtubeUrl = formData.get("youtubeUrl") as string
    const metaTitle = formData.get("metaTitle") as string
    const metaDescription = formData.get("metaDescription") as string
    const metaKeywords = formData.get("metaKeywords") as string
    const seoLanguage = formData.get("seoLanguage") as string

    console.log("[v0] Post data:", { title, excerpt, content, coverImage, published, imagesCount: images.length })

    const postId = await createPost({
      title,
      excerpt,
      content,
      coverImage,
      youtubeUrl: youtubeUrl || null,
      published,
      images,
      imageDescriptions,
      meta_title: metaTitle || null,
      meta_description: metaDescription || null,
      meta_keywords: metaKeywords || null,
      seo_language: seoLanguage || "en",
    })

    console.log("[v0] Post created successfully with ID:", postId)

    revalidatePath("/admin/dashboard")
    revalidatePath("/")
  } catch (error) {
    console.error("[v0] Create post error:", error)
    return { message: "Failed to create post. Please try again." }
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
    const youtubeUrl = formData.get("youtubeUrl") as string
    const published = formData.get("published") === "on"
    const galleryImagesJson = formData.get("galleryImages") as string
    const images = galleryImagesJson ? JSON.parse(galleryImagesJson) : []

    const imageDescriptionsJson = formData.get("imageDescriptions") as string
    const imageDescriptions = imageDescriptionsJson ? JSON.parse(imageDescriptionsJson) : {}

    const metaTitle = formData.get("metaTitle") as string
    const metaDescription = formData.get("metaDescription") as string
    const metaKeywords = formData.get("metaKeywords") as string
    const seoLanguage = formData.get("seoLanguage") as string

    await updatePost(id, {
      title,
      excerpt,
      content,
      coverImage,
      youtubeUrl: youtubeUrl || null,
      published,
      images,
      imageDescriptions,
      meta_title: metaTitle || null,
      meta_description: metaDescription || null,
      meta_keywords: metaKeywords || null,
      seo_language: seoLanguage || "en",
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

export async function reorderPostsAction(postIds: number[]) {
  try {
    await batchUpdatePostOrder(postIds)

    revalidatePath("/admin/dashboard", "page")
    revalidatePath("/", "page")

    return { success: true }
  } catch (error) {
    console.error("[v0] Reorder posts error:", error)
    return { success: false, error: "Failed to reorder posts" }
  }
}

export async function updatePostOrderAction(postId: number, newOrder: number) {
  try {
    await updatePostOrder(postId, newOrder)

    revalidatePath("/admin/dashboard", "page")
    revalidatePath("/", "page")

    return { success: true }
  } catch (error) {
    console.error("[v0] Update post order error:", error)
    return { success: false, error: "Failed to update post order" }
  }
}

export async function duplicatePostAction(postId: number) {
  try {
    const newPost = await duplicatePost(postId)
    revalidatePath("/admin/dashboard")
    revalidatePath("/")
    return { success: true, newPost }
  } catch (error) {
    console.error("[v0] Duplicate post error:", error)
    return { error: "Failed to duplicate post" }
  }
}
