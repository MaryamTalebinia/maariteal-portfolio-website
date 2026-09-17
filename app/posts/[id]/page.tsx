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
import { projectDisplayText } from "@/lib/project-display-text"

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

  const displayTitle = projectDisplayText(post.title, "title")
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

            <header className="mb-8 grid gap-6 md:grid-cols-[minmax(0,0.76fr)_minmax(0,0.24fr)] md:items-end md:gap-8">
              <div>
                <p className="mb-5 text-[0.56rem] font-semibold uppercase leading-none tracking-[0.18em] text-ink/55">
                  Maariteal / Project
                </p>
                <h1 className={`text-left font-sans ${displayTitle.length > 60 ? "text-[clamp(2rem,3vw,3rem)]" : "text-[clamp(2rem,4vw,4rem)]"} font-[300] uppercase leading-[1.08] tracking-[-0.045em] text-ink text-balance`}>
                  {displayTitle}
                </h1>
              </div>
              <p className="text-sm leading-relaxed text-ink md:text-base md:text-right">
                Published <time className="whitespace-nowrap" dateTime={post.created_at.toISOString()}>{formatDate(post.created_at)}</time>
              </p>
            </header>

            {heroImage && (
              <PostHeroImage
                image={heroImage}
                title={displayTitle}
                allImages={allImageUrls}
                youtubeUrl={post.youtube_url}
              />
            )}

            <div className="mx-auto mt-14 max-w-5xl">
              {post.excerpt && (
                <p className="max-w-3xl text-[clamp(1.125rem,1.5vw,1.5rem)] font-normal leading-[1.5] tracking-[-0.02em] text-ink text-pretty">
                  {projectDisplayText(post.excerpt)}
                </p>
              )}

              {post.youtube_url && (
                <section className="mt-12" aria-label="Video showcase">
                  <p className="mb-3 text-[0.56rem] font-semibold uppercase leading-none tracking-[0.18em] text-ink/55">
                    Video Showcase
                  </p>
                  <YouTubeEmbed url={post.youtube_url} title={`${displayTitle} video showcase`} />
                </section>
              )}

              <div className="mt-12 border-t border-ink/20 pt-8 text-base leading-relaxed text-ink/82 md:text-lg">
                <div className="whitespace-pre-wrap text-pretty">{projectDisplayText(post.content)}</div>
              </div>
            </div>

            {galleryImages.length > 0 && (
              <section className="mt-24" aria-label="Image gallery">
                <h2 className="mb-8 text-right font-sans text-[clamp(1.75rem,3vw,3rem)] font-[300] uppercase leading-[1.1] tracking-[-0.045em] text-ink">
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
