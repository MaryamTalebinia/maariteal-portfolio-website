import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import vm from 'node:vm'
import ts from 'typescript'

export function load(relative, dependencies = {}) {
  const source = readFileSync(new URL(relative, import.meta.url), 'utf8')
  const output = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX } }).outputText
  const module = { exports: {} }
  vm.runInNewContext(output, { exports: module.exports, URL, Date, process: { env: {} }, require: id => {
    if (id in dependencies) return dependencies[id]
    throw new Error(`Unexpected dependency: ${id}`)
  } })
  return module.exports
}
const projectURLs = load('../lib/project-url.ts')
const seoHelpers = load('../lib/content-seo.ts', { './cms-content': load('../lib/cms-content.ts') })
const schemas = load('../lib/structured-data.ts', { './project-url': projectURLs, './site-url': { getSiteUrl: () => 'https://maariteal.com' }, './content-seo': seoHelpers })
const source = readFileSync(new URL('../app/(frontend)/layout.tsx', import.meta.url), 'utf8')
const ast = ts.createSourceFile('layout.tsx', source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX)
const declaration = ast.statements.flatMap(s => ts.isVariableStatement(s) ? [...s.declarationList.declarations] : []).find(d => d.name.getText(ast) === 'metadata')
const metadata = vm.runInNewContext(`(${declaration.initializer.getText(ast)})`, { URL, SITE_URL: 'https://maariteal.com', process: { env: {} } })

test('schemas omit unsupported search and unverifiable profile modification date', () => {
  assert.equal(schemas.generateWebsiteSchema().potentialAction, undefined)
  assert.equal(schemas.generateProfilePageSchema().dateModified, undefined)
})

const post = { id: 7, title: 'Example project', excerpt: 'Existing project description', content: '', published: true, created_at: new Date('2025-01-02'), updated_at: new Date('2025-02-03'), images: [] }
test('CreativeWork uses supported properties and only source-backed dates and classification', () => {
  const work = schemas.generateArticleSchema(post)
  assert.equal(work.datePublished, '2025-01-02T00:00:00.000Z')
  assert.equal(work.dateModified, '2025-02-03T00:00:00.000Z')
  assert.equal(work.artMedium, undefined) // VisualArtwork property, not CreativeWork
  assert.equal(work.genre, undefined) // Not every project is generative design
})

test('removed numbered URLs have no configured redirects', async () => {
  const config = (await import('../next.config.mjs')).default
  assert.deepEqual(await config.redirects?.() || [], [])
})

function projectPage(record, lookups = []) {
  const dependencies = Object.fromEntries(['react/jsx-runtime', 'next/link', '@/components/project-image-slider', '@/components/header', '@/components/youtube-embed', '@/components/social-links', '@/components/ui/button', 'lucide-react', '@/lib/youtube', '@/lib/image-alt', '@/lib/project-display-text'].map(id => [id, {}]))
  return load('../components/project-page.tsx', { ...dependencies, '@/lib/project-url': projectURLs, '@/lib/cms-projects': { getCMSProjectBySlug: async () => record?.published ? record : null },
    '@payloadcms/richtext-lexical/react': { RichText: () => null },
    '@/lib/cms-pages': { getPublicProjectPages: async () => [], pageURL: page => `/${page.slug}` },
    'next/navigation': { notFound() { throw new Error('NOT_FOUND') } },
    '@/lib/posts': { async getPostBySlug(slug) { lookups.push(slug); return record?.published && projectURLs.projectURL(record) === `/${slug}` ? record : null } },
    '@/lib/session': { async getSession() { return null } },
    '@/lib/cms': { cmsEnabled: () => false },
    '@/lib/site-url': { getSiteUrl: () => 'https://maariteal.com' },
    '@/lib/cms-content': load('../lib/cms-content.ts'),
    '@/lib/structured-data': schemas,
    '@/lib/content-seo': seoHelpers,
    '@/lib/reviewed-project-seo': { resolveReviewedProject: post => post },
  })
}

test('draft metadata and public pages are not exposed to anonymous crawlers', async () => {
  const page = projectPage({ ...post, published: false })
  await assert.rejects(page.generateMetadata({ params: Promise.resolve({ slug: 'example-project-7' }) }), /NOT_FOUND/)
  await assert.rejects(page.default({ params: Promise.resolve({ slug: 'example-project-7' }) }), /NOT_FOUND/)
})

test('invalid slugs do not query or resolve a project', async () => {
  for (const slug of ['', '/posts/7', '-project', 'Project', 'project/', 'project--name']) {
    const calls = []
    const page = projectPage(post, calls)
    await assert.rejects(page.generateMetadata({ params: Promise.resolve({ slug }) }), /NOT_FOUND/)
    await assert.rejects(page.default({ params: Promise.resolve({ slug }) }), /NOT_FOUND/)
    assert.equal(calls.length, 0)
  }
})

test('published project retains its own metadata and canonical', async () => {
  const metadata = await projectPage(post).generateMetadata({ params: Promise.resolve({ slug: 'example-project-7' }) })
  assert.equal(metadata.title, post.title)
  assert.equal(metadata.description, post.excerpt)
  assert.equal(metadata.alternates.canonical, 'https://maariteal.com/example-project-7')
})

test('homepage metadata and identity schemas share the approved positioning', () => {
  assert.equal(metadata.title.default, metadata.openGraph.title)
  assert.equal(metadata.description, metadata.openGraph.description)
  const person = schemas.generatePersonSchema()
  const website = schemas.generateWebsiteSchema()
  const profile = schemas.generateProfilePageSchema()
  assert.equal(person.jobTitle, 'Independent Art Director, AI Designer & Brand Designer')
  assert.equal(person.description, metadata.description)
  assert.equal(website.description, metadata.description)
  assert.equal(profile.description, metadata.description)
  assert.equal(profile.name, metadata.title.default)
  assert.equal(profile.mainEntity['@id'], person['@id'])
  assert.equal(profile.isPartOf['@id'], website['@id'])
  assert.doesNotMatch(JSON.stringify([person, website, profile]), /🐎|🐴|based in|Tehran/i)
})


test('slug metadata and structured data use the same canonical URL', async () => {
  const record = { ...post, slug: 'example-project' }
  const page = projectPage(record)
  const metadata = await page.generateMetadata({ params: Promise.resolve({ slug: 'example-project' }) })
  assert.equal(metadata.alternates.canonical, 'https://maariteal.com/example-project')
  assert.equal(metadata.openGraph.url, metadata.alternates.canonical)
  const work = schemas.generateArticleSchema(record)
  assert.equal(work.url, metadata.alternates.canonical)
  assert.equal(work['@id'], metadata.alternates.canonical + '#work')
  assert.equal(schemas.generateBreadcrumbSchema(record).itemListElement.at(-1).item, work.url)
  await assert.rejects(projectPage({ ...record, published: false }).generateMetadata({
    params: Promise.resolve({ slug: 'example-project' }),
  }), /NOT_FOUND/)
})


test('root slug routing renders projects while nested CMS pages retain their routes', async () => {
  const calls = []
  const ProjectPage = () => null
  const route = load('../app/(frontend)/[...segments]/page.tsx', {
    'react/jsx-runtime': { jsx: (type, props) => ({ type, props }), jsxs: (type, props) => ({ type, props }) },
    'next/link': {}, 'next/navigation': { notFound() { throw Error('NOT_FOUND') } },
    '@payloadcms/richtext-lexical/react': {}, '@/components/header': {}, '@/components/social-links': {},
    '@/lib/cms-content': load('../lib/cms-content.ts'),
    '@/lib/content-seo': seoHelpers,
    '@/lib/site-url': { getSiteUrl: () => 'https://maariteal.com' },
    '@/lib/cms': { cmsEnabled: () => true },
    '@/components/project-page': { default: ProjectPage, generateMetadata: async ({ params }) => ({ project: (await params).slug }) },
    '@/lib/posts': { getPostBySlug: async slug => slug === 'example-project' ? { id: 7 } : null },
    '@/lib/cms-pages': { getCMSPage: async segments => {
      calls.push(segments.join('/'))
      return segments.join('/') === 'services/illustration' ? { title: 'Illustration' } : null
    } },
  })
  const args = { params: Promise.resolve({ segments: ['example-project'] }) }
  assert.equal((await route.generateMetadata(args)).project, 'example-project')
  const rendered = await route.default(args)
  assert.equal(rendered.type, ProjectPage)
  assert.equal((await rendered.props.params).slug, 'example-project')
  assert.equal(calls.length, 0)
  const nested = await route.generateMetadata({ params: Promise.resolve({ segments: ['services', 'illustration'] }) })
  assert.equal(nested.alternates.canonical, 'https://maariteal.com/services/illustration')
  await assert.rejects(route.default({ params: Promise.resolve({ segments: ['missing'] }) }), /NOT_FOUND/)
  for (const segments of [['posts'], ['posts', '7'], ['posts', 'example-project']]) {
    await assert.rejects(route.default({ params: Promise.resolve({ segments }) }), /NOT_FOUND/)
    await assert.rejects(route.generateMetadata({ params: Promise.resolve({ segments }) }), /NOT_FOUND/)
  }
})
