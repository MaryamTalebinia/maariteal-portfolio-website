import ProjectPage, { generateMetadata as projectMetadata } from '@/components/project-page'
import { getPostBySlug } from '@/lib/posts'
import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { RichText } from '@payloadcms/richtext-lexical/react'
import { Header } from '@/components/header'
import { SocialLinks } from '@/components/social-links'
import { getCMSPage } from '@/lib/cms-pages'
import { getSiteUrl } from '@/lib/site-url'
import { textToRichText } from '@/lib/cms-content'
import { jsonLd, searchDescription, searchTitle } from '@/lib/content-seo'

export const dynamic = 'force-dynamic'

type Args = { params: Promise<{ segments: string[] }> }

export async function generateMetadata({ params }: Args): Promise<Metadata> {
  const { segments } = await params
  if (segments[0] === 'posts') notFound()
  if (segments.length === 1) {
    const project = await getPostBySlug(segments[0])
    if (project) return projectMetadata({ params: Promise.resolve({ slug: segments[0] }) })
  }
  const page = await getCMSPage(segments)
  if (!page) notFound()
  const url = `${getSiteUrl()}/${segments.join('/')}`
  const title = page.meta_title?.trim() || `${page.title} | Maariteal`
  const description = searchDescription(page.meta_description, page.excerpt, page.content, page.title)
  return {
    title: searchTitle(page.title, page.meta_title),
    description,
    alternates: { canonical: url },
    openGraph: { type: 'website', siteName: 'Maariteal Portfolio', title, description, url },
    twitter: { card: 'summary', title, description, creator: '@maritfuckinteal' },
  }
}

export default async function ContentPage({ params }: Args) {
  const { segments } = await params
  if (segments[0] === 'posts') notFound()
  if (segments.length === 1) {
    const project = await getPostBySlug(segments[0])
    if (project) return <ProjectPage params={Promise.resolve({ slug: segments[0] })} />
  }
  const page = await getCMSPage(segments)
  if (!page) notFound()
  const url = `${getSiteUrl()}/${segments.join('/')}`
  const pageSchema = {
    '@context': 'https://schema.org', '@type': 'WebPage', '@id': url, url,
    name: page.title,
    description: searchDescription(page.meta_description, page.excerpt, page.content, page.title),
    dateModified: page.updatedAt,
    inLanguage: page.seo_language || 'en',
  }
  return <div className="min-h-screen bg-background text-foreground">
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(pageSchema) }} />
    <Header />
    <main className="mx-auto max-w-5xl px-6 pb-24 pt-32">
      <nav aria-label="Breadcrumb" className="mb-8 flex flex-wrap gap-2 text-sm">
        <Link href="/">Home</Link>
        {page.breadcrumbs?.map((crumb, index) => <span key={crumb.id || index}>
          <span aria-hidden="true" className="mx-2">/</span>
          {index === (page.breadcrumbs?.length || 0) - 1
            ? <span aria-current="page">{crumb.label}</span>
            : <Link href={crumb.url || '/'}>{crumb.label}</Link>}
        </span>)}
      </nav>
      <h1 className="mb-8 text-5xl font-light uppercase tracking-tight">{page.title}</h1>
      {page.excerpt && <p className="mb-10 text-xl leading-relaxed">{page.excerpt}</p>}
      <RichText data={typeof page.content === 'string' ? textToRichText(page.content) : page.content} className="cms-content text-lg leading-relaxed" />
      <SocialLinks className="mt-20 border-t border-ink/16 pt-6" />
    </main>
  </div>
}
