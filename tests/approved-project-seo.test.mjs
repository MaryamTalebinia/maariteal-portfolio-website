import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, existsSync } from 'node:fs'
import vm from 'node:vm'
import ts from 'typescript'
const fixtures = JSON.parse(readFileSync(new URL('./fixtures/approved-project-seo.json', import.meta.url)))
function load(path, deps = {}) {
 const output = ts.transpileModule(readFileSync(new URL(path, import.meta.url), 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX } }).outputText
 const module = { exports: {} }
 vm.runInNewContext(output, { exports: module.exports, Date, require(id) { if (id in deps) return deps[id]; throw Error(id) } })
 return module.exports
}
const dataPath = new URL('../lib/reviewed-project-seo.json', import.meta.url)
const resolver = existsSync(dataPath) ? load('../lib/reviewed-project-seo.ts', { './reviewed-project-seo.json': { default: JSON.parse(readFileSync(dataPath)) } }) : { resolveReviewedProject: p => p }
const projectURLs = load('../lib/project-url.ts')
const seoHelpers = load('../lib/content-seo.ts', { './cms-content': load('../lib/cms-content.ts') })
const schemas = load('../lib/structured-data.ts', { './project-url': projectURLs, './site-url': { getSiteUrl: () => 'https://maariteal.com' }, './content-seo': seoHelpers })
function record(f) { return { id: f.id, ...f.source, updated_at: new Date(f.source.updated_at), created_at: new Date('2025-01-01'), excerpt: 'Unchanged excerpt', content: 'Unchanged body, role, approach and deliverables', published: true, images: [], seo_language: 'en' } }
function page(post) {
 const jsx = (type, props) => ({type, props})
 const deps = Object.fromEntries(['next/link','@/components/project-image-slider','@/components/header','@/components/youtube-embed','@/components/social-links','@/components/ui/button','lucide-react','@/lib/youtube','@/lib/image-alt'].map(k => [k, {}]))
 deps['@payloadcms/richtext-lexical/react'] = { RichText: () => null }
 deps['@/lib/cms-pages'] = { getPublicProjectPages: async () => [], pageURL: page => `/${page.slug}` }
 return load('../components/project-page.tsx', { ...deps, '@/lib/project-url': projectURLs, '@/lib/cms-projects': {}, 'react/jsx-runtime': { jsx, jsxs: jsx }, 'next/navigation': { notFound() { throw Error('NOT_FOUND') } }, '@/lib/posts': { getPostBySlug: async () => post }, '@/lib/session': { getSession: async () => null }, '@/lib/cms': { cmsEnabled: () => false }, '@/lib/site-url': { getSiteUrl: () => 'https://maariteal.com' }, '@/lib/structured-data': schemas, '@/lib/content-seo': seoHelpers, '@/lib/image-alt': { resolveImageAlt: () => 'Existing image description' }, '@/lib/project-display-text': { projectDisplayText: s => s }, '@/lib/reviewed-project-seo': resolver })
}
test('six approved records have exact coherent metadata, schema and only three Concept labels; all bodies preserved', async () => {
 assert.deepEqual(fixtures.map(f => f.id), [1,2,3,4,7,14])
 for (const f of fixtures) {
  const post = record(f)
  const resolved = resolver.resolveReviewedProject(post)
  const meta = await page(post).generateMetadata({params: Promise.resolve({slug: projectURLs.projectURL(post).slice(1)})})
  assert.equal(meta.title.absolute, f.meta_title)
  assert.equal(meta.description, f.meta_description)
  assert.equal(meta.openGraph.title, f.meta_title)
  assert.equal(meta.twitter.title, f.meta_title)
  assert.equal(meta.openGraph.description, f.meta_description)
  assert.equal(meta.twitter.description, f.meta_description)
  assert.equal(meta.openGraph.images[0].url, post.cover_image)
  assert.equal(schemas.generateArticleSchema(resolved).name, f.meta_title)
  assert.equal(schemas.generateArticleSchema(resolved).description, f.meta_description)
  assert.equal(resolved.conceptLabel ?? null, f.conceptLabel)
  for (const key of Object.keys(post).filter(k => !['meta_title','meta_description'].includes(k))) assert.equal(resolved[key], post[key], key)
  const rendered = JSON.stringify(await page(post).default({params: Promise.resolve({slug: projectURLs.projectURL(post).slice(1)})}))
  assert.equal(rendered.includes('"children":"Concept"'), f.conceptLabel === 'Concept')
  assert.equal(post.meta_title, f.source.meta_title)
 }
})
test('future admin edits and unrelated IDs are never masked by reviewed metadata', () => {
 for (const f of fixtures) {
  for (const [field,value] of Object.entries({ title:'Future project title', meta_title:'Future SEO title', meta_description:'Future SEO description', updated_at:new Date('2026-09-18'), cover_image:'https://example.com/new.jpg' })) {
   const post = {...record(f), [field]:value}
   assert.equal(resolver.resolveReviewedProject(post), post, field)
  }
 }
 for (const id of [8,9,10,11,12,13,15,16]) {
  const post = {...record(fixtures[0]), id}
  assert.equal(resolver.resolveReviewedProject(post), post)
 }
})
