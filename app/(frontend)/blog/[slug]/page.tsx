import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { RichText } from '@payloadcms/richtext-lexical/react'
import { Header } from '@/components/header'
import { SocialLinks } from '@/components/social-links'
import { getPublishedBlogPost } from '@/lib/blog'
import { getSiteUrl } from '@/lib/site-url'
import { textToRichText } from '@/lib/cms-content'
import { jsonLd, searchDescription, searchTitle } from '@/lib/content-seo'

export const dynamic = 'force-dynamic'
type Args = { params: Promise<{ slug: string }> }

export async function generateMetadata({ params }: Args): Promise<Metadata> {
  const { slug } = await params
  const post = await getPublishedBlogPost(slug)
  if (!post) notFound()
  const url = `${getSiteUrl()}/blog/${post.slug}`
  const title = post.meta_title?.trim() || `${post.title} | Maariteal`
  const description = searchDescription(post.meta_description, post.excerpt, post.content, post.title)
  return {
    title: searchTitle(post.title, post.meta_title),
    description,
    authors: [{ name: 'Maryam Talebi Nia', url: getSiteUrl() }],
    keywords: post.meta_keywords?.split(',').map(keyword => keyword.trim()).filter(Boolean),
    alternates: { canonical: url },
    openGraph: {
      type: 'article', siteName: 'Maariteal Portfolio', url, title, description,
      publishedTime: post.createdAt, modifiedTime: post.updatedAt,
      authors: ['Maryam Talebi Nia'],
    },
    twitter: { card: 'summary', title, description, creator: '@maritfuckinteal' },
  }
}

export default async function BlogPostPage({ params }: Args) {
  const { slug } = await params
  const post = await getPublishedBlogPost(slug)
  if (!post) notFound()
  const url = `${getSiteUrl()}/blog/${post.slug}`
  const description = searchDescription(post.meta_description, post.excerpt, post.content, post.title)
  const articleSchema = {
    '@context': 'https://schema.org', '@type': 'BlogPosting', '@id': `${url}#article`,
    headline: post.title, description, url,
    datePublished: post.createdAt, dateModified: post.updatedAt,
    author: { '@type': 'Person', name: 'Maryam Talebi Nia', url: getSiteUrl() },
    publisher: { '@type': 'Person', name: 'Maryam Talebi Nia', url: getSiteUrl() },
    mainEntityOfPage: { '@type': 'WebPage', '@id': url },
    inLanguage: post.seo_language || 'en',
    keywords: post.meta_keywords || undefined,
  }
  const breadcrumbSchema = {
    '@context': 'https://schema.org', '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: getSiteUrl() },
      { '@type': 'ListItem', position: 2, name: 'Blog', item: `${getSiteUrl()}/blog` },
      { '@type': 'ListItem', position: 3, name: post.title, item: url },
    ],
  }
  return <div className="min-h-screen bg-background text-foreground">
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(articleSchema) }} />
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(breadcrumbSchema) }} />
    <Header />
    <main className="mx-auto max-w-3xl px-6 pb-24 pt-32">
      <nav aria-label="Breadcrumb" className="mb-12 text-sm">
        <Link href="/">Home</Link><span aria-hidden="true" className="mx-2">/</span>
        <Link href="/blog">Blog</Link><span aria-hidden="true" className="mx-2">/</span>
        <span aria-current="page">{post.title}</span>
      </nav>
      <article>
        <time dateTime={post.createdAt} className="text-sm text-ink/60">
          {new Date(post.createdAt).toLocaleDateString('en', { year: 'numeric', month: 'long', timeZone: 'UTC' })}
        </time>
        <h1 className="mb-8 mt-3 text-5xl font-light leading-tight tracking-tight">{post.title}</h1>
        {post.excerpt && <p className="mb-10 text-xl leading-relaxed text-ink/75">{post.excerpt}</p>}
        <RichText data={typeof post.content === 'string' ? textToRichText(post.content) : post.content}
          className="cms-content text-lg leading-relaxed" />
      </article>
      <SocialLinks className="mt-20 border-t border-ink/16 pt-6" />
    </main>
  </div>
}
