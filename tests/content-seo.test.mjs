import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import vm from 'node:vm'
import ts from 'typescript'

function load(path, dependencies = {}) {
  const source = readFileSync(new URL(path, import.meta.url), 'utf8')
  const output = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX } }).outputText
  const module = { exports: {} }
  vm.runInNewContext(output, { exports: module.exports, Date, require(id) {
    if (id in dependencies) return dependencies[id]
    throw Error(`Unexpected dependency: ${id}`)
  } })
  return module.exports
}

const cmsContent = load('../lib/cms-content.ts')
const seo = load('../lib/content-seo.ts', { './cms-content': cmsContent })
const siteUrl = 'https://maariteal.com'
const post = {
  title: 'An image-free article', slug: 'image-free-article', excerpt: null,
  meta_title: null, meta_description: null, meta_keywords: null, seo_language: 'en',
  content: cmsContent.textToRichText('A thoughtful opening paragraph about visual storytelling.\n\nMore detail follows.'),
  createdAt: '2026-11-12T08:00:00.000Z', updatedAt: '2026-11-12T09:00:00.000Z',
}
const jsx = (type, props) => ({ type, props })
const blog = load('../app/(frontend)/blog/[slug]/page.tsx', {
  'react/jsx-runtime': { jsx, jsxs: jsx },
  'next/link': {}, 'next/navigation': { notFound() { throw Error('NOT_FOUND') } },
  '@payloadcms/richtext-lexical/react': { RichText: () => null },
  '@/components/header': { Header: () => null },
  '@/components/social-links': { SocialLinks: () => null },
  '@/lib/blog': { getPublishedBlogPost: async slug => slug === post.slug ? post : null },
  '@/lib/site-url': { getSiteUrl: () => siteUrl },
  '@/lib/cms-content': cmsContent,
  '@/lib/content-seo': seo,
})

function find(node, type) {
  if (!node || typeof node !== 'object') return []
  const matches = node.type === type ? [node] : []
  return [...matches, ...Object.values(node.props || {}).flatMap(value => Array.isArray(value)
    ? value.flatMap(child => find(child, type)) : find(value, type))]
}

test('editor search titles are exact and body text supplies a useful description', () => {
  assert.equal(seo.searchTitle('Article', 'Article | Maariteal').absolute, 'Article | Maariteal')
  assert.equal(seo.searchTitle('Article', null), 'Article')
  assert.match(seo.searchDescription(null, null, post.content, post.title), /^A thoughtful opening paragraph/)
  assert.equal(seo.searchDescription(' Custom description ', null, post.content, post.title), 'Custom description')
  assert.equal(seo.jsonLd({ title: '</script><script>alert(1)</script>' }).includes('</script>'), false)
})

test('image-free blog article has one H1, its own metadata, and valid article schema', async () => {
  const args = { params: Promise.resolve({ slug: post.slug }) }
  const metadata = await blog.generateMetadata(args)
  const url = `${siteUrl}/blog/${post.slug}`
  assert.equal(metadata.title, post.title)
  assert.equal(metadata.alternates.canonical, url)
  assert.equal(metadata.openGraph.url, url)
  assert.equal(metadata.openGraph.title, `${post.title} | Maariteal`)
  assert.equal(metadata.openGraph.description, metadata.description)
  assert.equal(metadata.twitter.description, metadata.description)
  const rendered = await blog.default(args)
  assert.equal(find(rendered, 'h1').length, 1)
  const schemas = find(rendered, 'script').map(script => JSON.parse(script.props.dangerouslySetInnerHTML.__html))
  const article = schemas.find(schema => schema['@type'] === 'BlogPosting')
  assert.equal(article.url, url)
  assert.equal(article.dateModified, post.updatedAt)
  assert.equal(article.image, undefined)
  assert.equal(schemas.find(schema => schema['@type'] === 'BreadcrumbList').itemListElement.at(-1).item, url)
})

test('blog index has its own social URL and description', () => {
  const index = load('../app/(frontend)/blog/page.tsx', {
    'react/jsx-runtime': { jsx, jsxs: jsx }, 'next/link': {},
    '@/components/header': { Header: () => null },
    '@/lib/blog': { getPublishedBlogPosts: async () => [] },
    '@/lib/site-url': { getSiteUrl: () => siteUrl },
  })
  assert.equal(index.metadata.openGraph.url, `${siteUrl}/blog`)
  assert.equal(index.metadata.openGraph.description, index.metadata.description)
  assert.equal(index.metadata.twitter.description, index.metadata.description)
})
