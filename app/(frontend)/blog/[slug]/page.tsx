import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { RichText } from '@payloadcms/richtext-lexical/react'
import { Header } from '@/components/header'
import { SocialLinks } from '@/components/social-links'
import { getPublishedBlogPost } from '@/lib/blog'
import { getSiteUrl } from '@/lib/site-url'
import { textToRichText } from '@/lib/cms-content'

export const dynamic = 'force-dynamic'
type Args = { params: Promise<{ slug: string }> }

export async function generateMetadata({ params }: Args): Promise<Metadata> {
  const { slug } = await params
  const post = await getPublishedBlogPost(slug)
  if (!post) notFound()
  const url = `${getSiteUrl()}/blog/${post.slug}`
  const title = post.meta_title || post.title
  const description = post.meta_description || post.excerpt || undefined
  return { title, description, alternates: { canonical: url },
    openGraph: { title, description, url, type: 'article' } }
}

export default async function BlogPostPage({ params }: Args) {
  const { slug } = await params
  const post = await getPublishedBlogPost(slug)
  if (!post) notFound()
  return <div className="min-h-screen bg-background text-foreground">
    <Header />
    <main className="mx-auto max-w-3xl px-6 pb-24 pt-32">
      <nav aria-label="Breadcrumb" className="mb-12 text-sm">
        <Link href="/">Home</Link><span aria-hidden="true" className="mx-2">/</span>
        <Link href="/blog">Blog</Link><span aria-hidden="true" className="mx-2">/</span>
        <span aria-current="page">{post.title}</span>
      </nav>
      <article>
        <time dateTime={post.createdAt} className="text-sm text-ink/60">
          {new Date(post.createdAt).toLocaleDateString('en', { year: 'numeric', month: 'long', day: 'numeric' })}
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
