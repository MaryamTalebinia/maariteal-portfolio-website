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
const schemas = load('../lib/structured-data.ts', { './site-url': { getSiteUrl: () => 'https://maariteal.com' } })
const source = readFileSync(new URL('../app/layout.tsx', import.meta.url), 'utf8')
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

test('only the four confirmed malformed legacy paths permanently redirect to their project', async () => {
  const config = (await import('../next.config.mjs')).default
  const redirects = await config.redirects?.() || []
  assert.deepEqual(redirects, [1, 2, 4, 7].map(id => ({ source: `/www.maariteal.com/posts/${id}`, destination: `/posts/${id}`, permanent: true })))
})

function projectPage(record, lookups = []) {
  const dependencies = Object.fromEntries(['react/jsx-runtime', 'next/link', '@/components/project-image-slider', '@/components/header', '@/components/youtube-embed', '@/components/social-links', '@/components/ui/button', 'lucide-react', '@/lib/youtube', '@/lib/image-alt', '@/lib/project-display-text'].map(id => [id, {}]))
  return load('../app/posts/[id]/page.tsx', { ...dependencies,
    'next/navigation': { notFound() { throw new Error('NOT_FOUND') } },
    '@/lib/posts': { async getPostById(id) { lookups.push(id); return record } },
    '@/lib/session': { async getSession() { return null } },
    '@/lib/site-url': { getSiteUrl: () => 'https://maariteal.com' },
    '@/lib/structured-data': schemas,
    '@/lib/reviewed-project-seo': { resolveReviewedProject: post => post },
  })
}

test('draft metadata and public pages are not exposed to anonymous crawlers', async () => {
  const page = projectPage({ ...post, published: false })
  await assert.rejects(page.generateMetadata({ params: Promise.resolve({ id: '7' }) }), /NOT_FOUND/)
  await assert.rejects(page.default({ params: Promise.resolve({ id: '7' }) }), /NOT_FOUND/)
})

test('noncanonical and invalid IDs do not silently resolve to another project', async () => {
  for (const id of ['7junk', '07', '-7', '0', '7.5', '9007199254740993']) {
    const calls = []
    const page = projectPage(post, calls)
    await assert.rejects(page.generateMetadata({ params: Promise.resolve({ id }) }), /NOT_FOUND/)
    await assert.rejects(page.default({ params: Promise.resolve({ id }) }), /NOT_FOUND/)
    assert.equal(calls.length, 0)
  }
})

test('published project retains its own metadata and canonical', async () => {
  const metadata = await projectPage(post).generateMetadata({ params: Promise.resolve({ id: '7' }) })
  assert.equal(metadata.title, post.title)
  assert.equal(metadata.description, post.excerpt)
  assert.equal(metadata.alternates.canonical, 'https://maariteal.com/posts/7')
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
