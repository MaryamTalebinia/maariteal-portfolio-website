import { notFound } from 'next/navigation'
import Link from "next/link"
import { getPostById } from "@/lib/posts"
import { getSession } from "@/lib/session"
import { PostGallery } from "@/components/post-gallery"
import { PostHeroImage } from "@/components/post-hero-image"
import { Header } from "@/components/header"
import { YouTubeEmbed } from "@/components/youtube-embed"
import { SocialLinks } from "@/components/social-links"
import { Button } from "@/components/ui/button"
import { Edit } from 'lucide-react'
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

      <div className="min-h-screen bg-background text-foreground">
        <Header />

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

        <article className="relative bg-background px-3 pb-24 pt-28 md:px-7 md:pt-32">
          <div className="mx-auto max-w-[94rem]">
            <Link href="/" className="mb-10 inline-block text-[0.58rem] font-semibold uppercase tracking-[-0.015em] text-ink transition-opacity duration-200 hover:opacity-45">
              ← Back to work
            </Link>

            <header className="mb-8 grid gap-8 md:grid-cols-[0.36fr_0.64fr] md:items-end">
              <div>
                <p className="text-[0.56rem] font-semibold uppercase leading-none tracking-[0.18em] text-ink/55">
                  Maariteal / Project
                </p>
                <p className="mt-5 max-w-[17rem] text-[0.58rem] font-semibold uppercase leading-[1.2] tracking-[-0.025em] text-ink">
                  Published {formatDate(post.created_at)} · Updated {formatDate(post.updated_at)}
                </p>
              </div>

              <h1 className="text-right font-sans text-[clamp(3.2rem,8vw,10.4rem)] font-[260] uppercase leading-[0.82] tracking-[-0.08em] text-ink text-balance">
                {post.title}
              </h1>
            </header>

            {heroImage && (
              <PostHeroImage
                image={heroImage}
                title={post.title}
                allImages={allImageUrls}
                youtubeUrl={post.youtube_url}
              />
            )}

            <div className="mx-auto mt-14 max-w-5xl">
              {post.excerpt && (
                <p className="max-w-3xl text-[clamp(1.4rem,2.6vw,3.2rem)] font-light leading-[1.02] tracking-[-0.06em] text-ink text-pretty">
                  {post.excerpt}
                </p>
              )}

              {post.youtube_url && (
                <section className="mt-12" aria-label="Video showcase">
                  <p className="mb-3 text-[0.56rem] font-semibold uppercase leading-none tracking-[0.18em] text-ink/55">
                    Video Showcase
                  </p>
                  <YouTubeEmbed url={post.youtube_url} title={`${post.title} video showcase`} />
                </section>
              )}

              <div className="mt-12 border-t border-ink/20 pt-8 text-base leading-relaxed text-ink/82 md:text-lg">
                <div className="whitespace-pre-wrap text-pretty">{post.content}</div>
              </div>
            </div>

            {galleryImages.length > 0 && (
              <section className="mt-24" aria-label="Image gallery">
                <h2 className="mb-8 text-right font-sans text-[clamp(2.8rem,7vw,8.5rem)] font-[260] uppercase leading-[0.82] tracking-[-0.08em] text-ink">
                  Gallery
                </h2>
                <PostGallery images={galleryImages} coverImage={post.cover_image} />
              </section>
            )}

            <SocialLinks className="mt-20 border-t border-ink/16 pt-6" />
          </div>
        </article>
      </div>
    </>
  )
}
