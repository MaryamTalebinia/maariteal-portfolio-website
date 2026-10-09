import { sql, initializeDatabase } from "./db"
import { cmsEnabled } from "./cms"
import { projectURL } from "./project-url"
import type { CmsProject } from '@/payload-types'

function requireLegacyCMS() {
  if (cmsEnabled()) throw new Error("Content is now managed in Payload at /cms")
}

export interface Post {
  id: number
  slug?: string | null
  title: string
  excerpt: string | null
  content: string
  rich_content?: Exclude<CmsProject['content'], string>
  cover_image: string | null
  cover_alt?: string | null
  youtube_url?: string | null
  published: boolean
  display_order: number
  meta_title?: string | null
  meta_description?: string | null
  meta_keywords?: string | null
  seo_language?: string
  created_at: Date
  updated_at: Date
}

export interface PostImage {
  id: number
  post_id: number
  image_url: string
  alt_text?: string | null
  display_order: number
  created_at: Date
}

export async function getAllPosts(): Promise<(Post & { images: PostImage[] })[]> {
  if (cmsEnabled()) return (await import("./cms-projects")).getCMSProjects()
  requireLegacyCMS()
  await initializeDatabase()
  const posts = await sql`
    SELECT * FROM posts 
    WHERE published = true 
    ORDER BY display_order ASC, created_at DESC
  `

  // Fetch images for each post
  const postsWithImages = await Promise.all(
    (posts as Post[]).map(async (post) => {
      const images = await sql`
        SELECT * FROM post_images 
        WHERE post_id = ${post.id} 
        ORDER BY display_order ASC
      `
      return {
        ...post,
        images: images as PostImage[],
      }
    }),
  )

  return postsWithImages
}

export async function getAllPostsForAdmin(): Promise<(Post & { images: PostImage[] })[]> {
  requireLegacyCMS()
  await initializeDatabase()
  const posts = await sql`
    SELECT * FROM posts 
    ORDER BY display_order ASC, created_at DESC
  `

  const postsWithImages = await Promise.all(
    (posts as Post[]).map(async (post) => {
      const images = await sql`
        SELECT * FROM post_images 
        WHERE post_id = ${post.id} 
        ORDER BY display_order ASC
      `
      return {
        ...post,
        images: images as PostImage[],
      }
    }),
  )

  return postsWithImages
}

export async function getPostBySlug(slug: string): Promise<(Post & { images: PostImage[] }) | null> {
  if (cmsEnabled()) return (await import("./cms-projects")).getCMSProjectBySlug(slug)
  const posts = await getAllPosts()
  return posts.find(post => projectURL(post) === `/${slug}`) || null
}

export async function getPostById(id: number): Promise<(Post & { images: PostImage[] }) | null> {
  if (cmsEnabled()) return (await import("./cms-projects")).getCMSProject(id)
  requireLegacyCMS()
  await initializeDatabase()
  const posts = await sql`
    SELECT * FROM posts 
    WHERE id = ${id}
  `

  if (posts.length === 0) return null

  const images = await sql`
    SELECT * FROM post_images 
    WHERE post_id = ${id} 
    ORDER BY display_order ASC
  `

  return {
    ...(posts[0] as Post),
    images: images as PostImage[],
  }
}

export async function createPost(data: {
  title: string
  excerpt: string
  content: string
  coverImage: string
  youtubeUrl?: string | null
  published: boolean
  images: string[]
  imageDescriptions?: { [url: string]: string }
  meta_title?: string | null
  meta_description?: string | null
  meta_keywords?: string | null
  seo_language?: string
}): Promise<number> {
  requireLegacyCMS()
  await initializeDatabase()

  const maxOrderResult = await sql`
    SELECT COALESCE(MAX(display_order), -1) as max_order FROM posts
  `
  const nextOrder = maxOrderResult[0].max_order + 1

  const result = await sql`
    INSERT INTO posts (title, excerpt, content, cover_image, youtube_url, published, display_order, meta_title, meta_description, meta_keywords, seo_language)
    VALUES (${data.title}, ${data.excerpt}, ${data.content}, ${data.coverImage}, ${data.youtubeUrl ?? null}, ${data.published}, ${nextOrder}, ${data.meta_title}, ${data.meta_description}, ${data.meta_keywords}, ${data.seo_language})
    RETURNING id
  `

  const postId = result[0].id

  for (let i = 0; i < data.images.length; i++) {
    const imageUrl = data.images[i]
    const altText = data.imageDescriptions?.[imageUrl] || null
    await sql`
      INSERT INTO post_images (post_id, image_url, alt_text, display_order)
      VALUES (${postId}, ${imageUrl}, ${altText}, ${i})
    `
  }

  return postId
}

export async function updatePost(
  id: number,
  data: {
    title: string
    excerpt: string
    content: string
    coverImage: string
    youtubeUrl?: string | null
    published: boolean
    images: string[]
    imageDescriptions?: { [url: string]: string }
    meta_title?: string | null
    meta_description?: string | null
    meta_keywords?: string | null
    seo_language?: string
  },
): Promise<void> {
  requireLegacyCMS()
  await initializeDatabase()

  await sql`
    UPDATE posts
    SET title = ${data.title},
        excerpt = ${data.excerpt},
        content = ${data.content},
        cover_image = ${data.coverImage},
        youtube_url = ${data.youtubeUrl ?? null},
        published = ${data.published},
        updated_at = CURRENT_TIMESTAMP,
        meta_title = ${data.meta_title},
        meta_description = ${data.meta_description},
        meta_keywords = ${data.meta_keywords},
        seo_language = ${data.seo_language}
    WHERE id = ${id}
  `

  // Delete existing images
  await sql`DELETE FROM post_images WHERE post_id = ${id}`

  for (let i = 0; i < data.images.length; i++) {
    const imageUrl = data.images[i]
    const altText = data.imageDescriptions?.[imageUrl] || null
    await sql`
      INSERT INTO post_images (post_id, image_url, alt_text, display_order)
      VALUES (${id}, ${imageUrl}, ${altText}, ${i})
    `
  }
}

export async function deletePost(id: number): Promise<void> {
  requireLegacyCMS()
  await initializeDatabase()
  await sql`DELETE FROM posts WHERE id = ${id}`
}

export async function isImageInUse(imageUrl: string): Promise<boolean> {
  requireLegacyCMS()
  await initializeDatabase()

  // Check if image is used as cover image
  const coverImageCheck = await sql`
    SELECT COUNT(*) as count FROM posts 
    WHERE cover_image = ${imageUrl}
  `

  if (coverImageCheck[0].count > 0) return true

  // Check if image is in gallery
  const galleryImageCheck = await sql`
    SELECT COUNT(*) as count FROM post_images 
    WHERE image_url = ${imageUrl}
  `

  return galleryImageCheck[0].count > 0
}

export async function getAllImagesInUse(): Promise<string[]> {
  requireLegacyCMS()
  await initializeDatabase()

  const coverImages = await sql`
    SELECT DISTINCT cover_image FROM posts 
    WHERE cover_image IS NOT NULL
  `

  const galleryImages = await sql`
    SELECT DISTINCT image_url FROM post_images
  `

  const allImages = [
    ...coverImages.map((row: any) => row.cover_image),
    ...galleryImages.map((row: any) => row.image_url),
  ]

  return allImages.filter(Boolean)
}

export async function updatePostOrder(postId: number, newOrder: number): Promise<void> {
  requireLegacyCMS()
  await initializeDatabase()
  await sql`
    UPDATE posts 
    SET display_order = ${newOrder}
    WHERE id = ${postId}
  `
}

export async function batchUpdatePostOrder(postIds: number[]): Promise<void> {
  requireLegacyCMS()
  await initializeDatabase()

  console.log("[v0] Updating post order in database, total posts:", postIds.length)

  for (let i = 0; i < postIds.length; i++) {
    console.log(`[v0] Setting post ${postIds[i]} to order ${i}`)
    await sql`
      UPDATE posts 
      SET display_order = ${i}
      WHERE id = ${postIds[i]}
    `
  }

  console.log("[v0] Database update complete")
}

export async function searchPosts(query: string): Promise<(Post & { images: PostImage[] })[]> {
  requireLegacyCMS()
  await initializeDatabase()
  const searchTerm = `%${query}%`

  const posts = await sql`
    SELECT * FROM posts 
    WHERE title ILIKE ${searchTerm} 
       OR excerpt ILIKE ${searchTerm}
       OR content ILIKE ${searchTerm}
    ORDER BY display_order ASC, created_at DESC
  `

  const postsWithImages = await Promise.all(
    (posts as Post[]).map(async (post) => {
      const images = await sql`
        SELECT * FROM post_images 
        WHERE post_id = ${post.id} 
        ORDER BY display_order ASC
      `
      return {
        ...post,
        images: images as PostImage[],
      }
    }),
  )

  return postsWithImages
}

export async function duplicatePost(id: number): Promise<(Post & { images: PostImage[] }) | null> {
  requireLegacyCMS()
  await initializeDatabase()

  const originalPost = await getPostById(id)
  if (!originalPost) return null

  // Get the max display_order to place duplicated post at the end
  const maxOrderResult = await sql`
    SELECT COALESCE(MAX(display_order), -1) as max_order FROM posts
  `
  const nextOrder = maxOrderResult[0].max_order + 1

  // Create new post with "(Copy)" appended to title
  const result = await sql`
    INSERT INTO posts (title, excerpt, content, cover_image, youtube_url, published, display_order, meta_title, meta_description, meta_keywords, seo_language)
    VALUES (
      ${originalPost.title + " (Copy)"},
      ${originalPost.excerpt},
      ${originalPost.content},
      ${originalPost.cover_image},
      ${originalPost.youtube_url ?? null},
      false,
      ${nextOrder},
      ${originalPost.meta_title},
      ${originalPost.meta_description},
      ${originalPost.meta_keywords},
      ${originalPost.seo_language}
    )
    RETURNING id
  `

  const newPostId = result[0].id

  // Duplicate gallery images
  for (let i = 0; i < originalPost.images.length; i++) {
    await sql`
      INSERT INTO post_images (post_id, image_url, alt_text, display_order)
      VALUES (${newPostId}, ${originalPost.images[i].image_url}, ${originalPost.images[i].alt_text}, ${i})
    `
  }

  return await getPostById(newPostId)
}
