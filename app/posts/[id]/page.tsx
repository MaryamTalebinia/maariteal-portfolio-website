import { notFound } from "next/navigation"
import Link from "next/link"
import { getPostById } from "@/lib/posts"
import { getSession } from "@/lib/session"
import { PostGallery } from "@/components/post-gallery"
import { PostHeroImage } from "@/components/post-hero-image"
import { Button } from "@/components/ui/button"
import { ArrowLeft, Edit } from "lucide-react"
import type { Metadata } from "next"

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>
}): Promise<Metadata> {
  const { id } = await params
  const post = await getPostById(Number.parseInt(id))

  if (!post) {
    return {
      title: "Post Not Found",
    }
  }

  return {
    title: post.meta_title || post.title,
    description: post.meta_description || post.excerpt || undefined,
    keywords: post.meta_keywords?.split(",").map((k) => k.trim()) || [],
    openGraph: {
      title: post.meta_title || post.title,
      description: post.meta_description || post.excerpt || undefined,
      images: post.cover_image ? [post.cover_image] : [],
      type: "article",
    },
    twitter: {
      card: "summary_large_image",
      title: post.meta_title || post.title,
      description: post.meta_description || post.excerpt || undefined,
      images: post.cover_image ? [post.cover_image] : [],
    },
    alternates: {
      languages: post.seo_language
        ? {
            [post.seo_language]: `/posts/${post.id}`,
          }
        : undefined,
    },
  }
}

export default async function PostPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const post = await getPostById(Number.parseInt(id))
  const session = await getSession()

  if (!post) {
    notFound()
  }

  const galleryImages = post.images.map((img) => img.image_url)
  const allImages = [...(post.cover_image ? [post.cover_image] : []), ...galleryImages]

  return (
    <div className="min-h-screen bg-background">
      {post.cover_image && <PostHeroImage image={post.cover_image} title={post.title} allImages={allImages} />}

      <div className="fixed top-6 left-6 z-30">
        <Link href="/">
          <Button
            variant="secondary"
            size="sm"
            className="shadow-lg backdrop-blur-sm bg-background/80 hover:bg-background/90"
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back
          </Button>
        </Link>
      </div>

      {session && (
        <div className="fixed top-6 right-6 z-30">
          <Link href={`/admin/dashboard/edit/${post.id}`}>
            <Button size="sm" className="shadow-lg">
              <Edit className="w-4 h-4 mr-2" />
              Edit
            </Button>
          </Link>
        </div>
      )}

      <article className="relative bg-background">
        <div className="container mx-auto px-6 md:px-12 py-16 max-w-4xl">
          {/* Title and excerpt */}
          <div className="mb-12">
            <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold mb-6 text-balance leading-tight">{post.title}</h1>
            {post.excerpt && (
              <p className="text-xl md:text-2xl text-muted-foreground text-pretty leading-relaxed">{post.excerpt}</p>
            )}
          </div>

          {/* Main content */}
          <div className="prose prose-lg md:prose-xl max-w-none mb-16">
            <div className="text-foreground/90 leading-relaxed whitespace-pre-wrap text-pretty">{post.content}</div>
          </div>

          {galleryImages.length > 0 && (
            <div className="mt-20">
              <h2 className="text-2xl md:text-3xl font-bold mb-8 text-balance">Gallery</h2>
              <PostGallery images={galleryImages} coverImage={post.cover_image} />
            </div>
          )}
        </div>
      </article>
    </div>
  )
}
