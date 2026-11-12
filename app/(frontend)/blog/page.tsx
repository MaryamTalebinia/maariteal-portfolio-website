import type { Metadata } from 'next'
import Link from 'next/link'
import { Header } from '@/components/header'
import { getPublishedBlogPosts } from '@/lib/blog'
import { getSiteUrl } from '@/lib/site-url'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Blog',
  description: 'Articles and notes on art direction, AI design, and visual storytelling by Maryam Talebi Nia.',
  alternates: { canonical: `${getSiteUrl()}/blog` },
  openGraph: {
    type: 'website', siteName: 'Maariteal Portfolio',
    url: `${getSiteUrl()}/blog`, title: 'Blog | Maariteal',
    description: 'Articles and notes on art direction, AI design, and visual storytelling by Maryam Talebi Nia.',
  },
  twitter: {
    card: 'summary', title: 'Blog | Maariteal',
    description: 'Articles and notes on art direction, AI design, and visual storytelling by Maryam Talebi Nia.',
  },
}

export default async function BlogIndex() {
  const posts = await getPublishedBlogPosts()
  return <div className="min-h-screen bg-background text-foreground">
    <Header />
    <main className="mx-auto max-w-5xl px-6 pb-24 pt-32">
      <Link href="/" className="text-sm underline underline-offset-4">← Home</Link>
      <h1 className="mb-12 mt-8 text-5xl font-light uppercase tracking-tight">Blog</h1>
      {posts.length ? <ol className="divide-y divide-ink/20 border-t border-ink/20">
        {posts.map(post => <li key={post.id} className="py-8">
          <article>
            <time dateTime={post.createdAt} className="text-sm text-ink/60">
              {new Date(post.createdAt).toLocaleDateString('en', { year: 'numeric', month: 'long', timeZone: 'UTC' })}
            </time>
            <h2 className="mt-2 text-2xl font-light tracking-tight md:text-3xl">
              <Link href={`/blog/${post.slug}`} className="underline-offset-4 hover:underline">{post.title}</Link>
            </h2>
            {post.excerpt && <p className="mt-3 max-w-2xl leading-relaxed text-ink/75">{post.excerpt}</p>}
          </article>
        </li>)}
      </ol> : <p>No articles have been published yet.</p>}
    </main>
  </div>
}
