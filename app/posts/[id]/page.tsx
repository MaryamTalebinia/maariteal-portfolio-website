import { notFound } from 'next/navigation'
import Link from "next/link"
import { getPostById } from "@/lib/posts"
import { getSession } from "@/lib/session"
import { PostGallery } from "@/components/post-gallery"
import { PostHeroImage } from "@/components/post-hero-image"
import { Button } from "@/components/ui/button"
import { ArrowLeft, Edit } from 'lucide-react'
import type { Metadata } from "next"
import { generateArticleSchema, generateBreadcrumbSchema, generateImageGallerySchema } from "@/lib/structured-data"
import { getYouTubeThumbnail } from "@/lib/youtube"
import { getSiteUrl } from "@/lib/site-url"

function formatDate(date: Date) {
  return new Intl.DateTimeFormat("en", {
    year: "numeric",
    month: "long",
    day: "numeric",
  }).format(date)
}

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

  const SITE_URL = getSiteUrl()

  return {
    title: post.meta_title || post.title,
    description: post.meta_description || post.excerpt || undefined,
    keywords: post.meta_keywords?.split(",").map((k) => k.trim()) || [],
    authors: [{ name: "Maryam Talebi Nia" }],
    openGraph: {
      type: "article",
      locale: post.seo_language || "en_US",
      url: `${SITE_URL}/posts/${post.id}`,
      title: post.meta_title || post.title,
      description: post.meta_description || post.excerpt || undefined,
      images: post.cover_image
        ? [
            {
              url: post.cover_image,
              alt: post.title,
            },
          ]
        : [],
      publishedTime: post.created_at.toISOString(),
      modifiedTime: post.updated_at.toISOString(),
      authors: ["Maryam Talebi Nia"],
    },
    twitter: {
      card: "summary_large_image",
      title: post.meta_title || post.title,
      description: post.meta_description || post.excerpt || undefined,
      images: post.cover_image ? [post.cover_image] : [],
      creator: "@maritfuckinteal",
    },
    alternates: {
      canonical: `${SITE_URL}/posts/${post.id}`,
      languages: post.seo_language
        ? {
            [post.seo_language]: `${SITE_URL}/posts/${post.id}`,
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

  const galleryImages = post.images
  const ytThumb = post.youtube_url ? getYouTubeThumbnail(post.youtube_url) : null
  const heroImage = post.cover_image || ytThumb
  const allImageUrls = [...(heroImage ? [heroImage] : []), ...post.images.map((img) => img.image_url)]

  const articleSchema = generateArticleSchema(post)
  const breadcrumbSchema = generateBreadcrumbSchema(post)
  const imageGallerySchema = galleryImages.length > 0 ? generateImageGallerySchema(allImageUrls) : null

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(articleSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }} />
      {imageGallerySchema && (
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(imageGallerySchema) }} />
      )}

      <div className="min-h-screen bg-background">
        {heroImage && (
          <PostHeroImage
            image={heroImage}
            title={post.title}
            allImages={allImageUrls}
            youtubeUrl={post.youtube_url}
          />
        )}

        <nav className="fixed top-6 left-6 z-30" aria-label="Navigation">
          <Link href="/">
            <Button
              variant="secondary"
              size="sm"
              className="shadow-lg backdrop-blur-sm bg-background/80 hover:bg-background/90"
              aria-label="Back to home"
            >
              <ArrowLeft className="w-4 h-4 mr-2" aria-hidden="true" />
              Back
            </Button>
          </Link>
        </nav>

        {session && (
          <div className="fixed top-6 right-6 z-30">
            <Link href={`/admin/dashboard/edit/${post.id}`}>
              <Button size="sm" className="shadow-lg" aria-label="Edit post">
                <Edit className="w-4 h-4 mr-2" aria-hidden="true" />
                Edit
              </Button>
            </Link>
          </div>
        )}

        <article className="relative bg-background">
          <div className="container mx-auto px-6 md:px-12 py-16 max-w-4xl">
            {/* Title and excerpt */}
            <header className="mb-12">
              <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold mb-6 text-balance leading-tight">
                {post.title}
              </h1>
              {post.excerpt && (
                <p className="text-xl md:text-2xl text-muted-foreground text-pretty leading-relaxed">{post.excerpt}</p>
              )}
              <p className="mt-6 text-xs uppercase tracking-[0.24em] text-muted-foreground">
                Published {formatDate(post.created_at)} · Updated {formatDate(post.updated_at)} · Maryam Talebi Nia / Maariteal
              </p>
            </header>

            {/* Main content */}
            <div className="prose prose-lg md:prose-xl max-w-none mb-16">
              {post.excerpt && (
                <section className="mb-10 rounded-3xl border border-border/70 bg-card/50 p-6">
                  <h2 className="mb-3 text-2xl font-bold text-foreground">What is this project?</h2>
                  <p className="text-foreground/80 leading-relaxed text-pretty">
                    {post.excerpt} This Maariteal project is part of Maryam Talebi Nia&apos;s generative design portfolio, where AI visual art, art direction, and computational image-making are shaped into a clear visual system.
                  </p>
                </section>
              )}
              <h2 className="mb-5 text-2xl font-bold text-foreground">How was it made?</h2>
              <div className="text-foreground/90 leading-relaxed whitespace-pre-wrap text-pretty">{post.content}</div>
              <section className="mt-10 rounded-3xl border border-border/70 bg-card/50 p-6">
                <h2 className="mb-3 text-2xl font-bold text-foreground">Why it matters</h2>
                <p className="text-foreground/80 leading-relaxed text-pretty">
                  The work shows how references, composition, color, atmosphere, and production constraints can be tuned into a finished visual direction. It reflects Maariteal&apos;s focus on cinematic image systems, creative strategy, and AI-assisted visual storytelling.
                </p>
              </section>
            </div>

            {galleryImages.length > 0 && (
              <section className="mt-20" aria-label="Image gallery">
                <h2 className="text-2xl md:text-3xl font-bold mb-8 text-balance">Gallery</h2>
                <PostGallery images={galleryImages} coverImage={post.cover_image} />
              </section>
            )}
          </div>
        </article>
      </div>
    </>
  )
}
