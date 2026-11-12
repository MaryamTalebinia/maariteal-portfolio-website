import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import vm from 'node:vm'
import ts from 'typescript'

function load(file, deps = {}, env = {}) {
  const output = ts.transpileModule(readFileSync(new URL(file, import.meta.url), 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText
  const module = { exports: {} }
  vm.runInNewContext(output, { exports: module.exports, Date, process: { env, cwd: () => '/workspace' }, require(id) {
    if (id === 'payload') return { APIError: Error }
    if (id === '@payloadcms/plugin-nested-docs') return { createBreadcrumbsField: () => ({ name: 'breadcrumbs', type: 'array', fields: [] }) }
    if (id in deps) return deps[id]
    if (id === './cms-content' || id === '../lib/cms-content') return content
    throw new Error(`Unexpected dependency: ${id}`)
  } })
  return module.exports
}

const access = load('../collections/access.ts')
const content = load('../lib/cms-content.ts')

test('projects and pages share rich text, accept plain text and normalize body H1 without losing formatting', () => {
  const deps = { './access': access, '../lib/project-url': projectURLs, './Projects': { seoFields: [] } }
  for (const [file, name] of [['../collections/Projects.ts', 'Projects'], ['../collections/Pages.ts', 'Pages']]) {
    const collection = load(file, deps)[name]
    const field = collection.fields.find(field => field.type === 'tabs').tabs[0].fields.find(field => field.name === 'content')
    assert.equal(field.type, 'richText')
    const plain = 'First line\nSecond line\n\nSecond paragraph'
    assert.equal(content.richTextToText(field.hooks.beforeValidate[0]({value: plain})), plain)
    const rich = content.textToRichText('Bold heading')
    Object.assign(rich.root.children[0], {type: 'heading', tag: 'h1'})
    rich.root.children[0].children[0].format = 1
    const saved = field.hooks.beforeValidate[0]({value: rich})
    assert.equal(saved.root.children[0].tag, 'h2')
    assert.equal(saved.root.children[0].children[0].format, 1)
    assert.equal(rich.root.children[0].tag, 'h1', 'normalization leaves its input intact')
    assert.equal(field.hooks.beforeValidate[0]({value: undefined}), undefined)
  }
  const rich = content.textToRichText('Formatted body')
  rich.root.children[0].children[0].format = 1
  const { projectToPost } = load('../lib/cms-projects.ts', {'./cms': {}})
  const post = projectToPost({content: rich, createdAt: '2026-01-01', updatedAt: '2026-01-01'})
  assert.equal(post.content, 'Formatted body')
  assert.equal(post.rich_content, rich)
})

test('local image storage requires an explicit flag and remains disabled on Vercel', () => {
  const deps = { './access': access, 'node:path': { default: { resolve: (...parts) => parts.join('/') } } }
  assert.equal(load('../collections/Media.ts', deps).Media.upload.disableLocalStorage, true)
  assert.equal(load('../collections/Media.ts', deps, { CMS_LOCAL_UPLOADS: '1' }).Media.upload.disableLocalStorage, false)
  assert.equal(load('../collections/Media.ts', deps, { CMS_LOCAL_UPLOADS: '1', VERCEL: '1' }).Media.upload.disableLocalStorage, true)
})

test('anonymous readers can only query published documents and cannot mutate content or users', () => {
  assert.equal(JSON.stringify(access.publishedOrAuthenticated({ req: {} })), '{"published":{"equals":true}}')
  assert.equal(access.authenticated({ req: {} }), false)
  assert.equal(access.publishedOrAuthenticated({ req: { user: { id: 1, collection: 'cms-users' } } }), true)
  assert.equal(access.authenticated({ req: { user: { id: 1, collection: 'payload-mcp-api-keys' } } }), false)
  const { Users } = load('../collections/Users.ts', { './access': access })
  for (const operation of ['read', 'create', 'update', 'delete']) {
    assert.equal(Users.access[operation]({ req: {} }), false)
  }
})

test('project adapter preserves public IDs, SEO, imported dates, gallery order and uploaded alt text', () => {
  const { projectToPost } = load('../lib/cms-projects.ts', { './cms': {} })
  const project = {
    id: 14, title: 'Project', content: 'Original body', published: true, display_order: 4,
    cover_image: 'https://example.com/old.jpg', cover: { url: 'https://example.com/upload.jpg', alt: 'Uploaded cover description' },
    legacyCreatedAt: '2024-01-01T00:00:00.000Z', legacyUpdatedAt: '2024-02-01T00:00:00.000Z',
    createdAt: '2026-01-01T00:00:00.000Z', updatedAt: '2026-02-01T00:00:00.000Z',
    meta_title: 'Reviewed title', meta_description: 'Reviewed description',
    images: [{ image_url: 'https://example.com/first.jpg', alt_text: 'First' },
      { image: { url: 'https://example.com/second.jpg', alt: 'Uploaded description' } }, {}],
  }
  const post = projectToPost(project)
  assert.equal(post.id, 14)
  assert.equal(post.cover_image, project.cover.url)
  assert.equal(post.cover_alt, 'Uploaded cover description')
  assert.equal(post.meta_title, 'Reviewed title')
  assert.equal(post.created_at.toISOString(), project.legacyCreatedAt)
  assert.equal(post.updated_at.toISOString(), project.legacyUpdatedAt)
  assert.equal(post.images[1].alt_text, 'Uploaded description')
  assert.equal(post.images[0].display_order, 0)
  assert.equal(post.images.length, 2)
  assert.equal(projectToPost({ ...project, legacyUpdatedAt: null }).updated_at.toISOString(), project.updatedAt)
})

function matches(doc, clause) {
  if (clause.and) return clause.and.every(part => matches(doc, part))
  return Object.entries(clause).every(([key, condition]) => {
    if ('equals' in condition) return doc[key] === condition.equals
    if ('not_equals' in condition) return doc[key] !== condition.not_equals
    if ('exists' in condition) return Boolean(doc[key] != null) === condition.exists
    return false
  })
}

function mockPayload(docs, projects = []) {
  return {
    async find(args) {
      const records = args.collection === 'cms-projects' ? projects : docs
      const visible = args.overrideAccess === false ? records.filter(doc => doc.published) : records
      return { docs: visible.filter(doc => !args.where || matches(doc, args.where)) }
    },
    async findByID({ id, collection }) { return (collection === 'cms-projects' ? projects : docs).find(doc => doc.id === id) },
  }
}

test('nested page routing requires each ancestor to be published; sitemap hides hidden subtrees', async () => {
  const docs = [
    { id: 1, slug: 'services', published: true },
    { id: 2, slug: 'illustration', parent: 1, published: true },
    { id: 3, slug: 'about', published: false },
    { id: 4, slug: 'experience', parent: 3, published: true },
    { id: 5, slug: 'draft', parent: 1, published: false },
  ]
  const { getCMSPage, getPublicCMSPages } = load('../lib/cms-pages.ts', {
    './cms': { cmsEnabled: () => true, getCMS: async () => mockPayload(docs) },
  })
  assert.equal((await getCMSPage(['services', 'illustration'])).id, 2)
  assert.equal(await getCMSPage(['illustration']), null)
  assert.equal(await getCMSPage(['about', 'experience']), null)
  assert.equal(await getCMSPage(['services', 'draft']), null)
  assert.equal(await getCMSPage(['services', 'missing']), null)
  assert.equal(JSON.stringify((await getPublicCMSPages()).map(doc => doc.id)), '[1,2]')
})

test('project page routing, sibling scopes, current breadcrumbs and hidden project subtrees', async () => {
  const projects = [{id: 10, slug: 'artwork', title: 'Artwork', published: true}, {id: 11, slug: 'draft-work', published: false}]
  const docs = [
    {id: 1, title: 'Process', slug: 'process', project: 10, published: true},
    {id: 2, title: 'Sketches', slug: 'sketches', parent: 1, published: true},
    {id: 3, slug: 'process', project: 11, published: true},
    {id: 4, slug: 'secret', parent: 3, published: true},
    {id: 5, slug: 'process', published: true},
  ]
  const payload = mockPayload(docs, projects)
  const {getCMSPage, getPublicCMSPages, getPublicProjectPages} = load('../lib/cms-pages.ts', {
    './cms': {cmsEnabled: () => true, getCMS: async () => payload},
  })
  assert.equal((await getCMSPage(['artwork','process'])).id, 1)
  assert.equal((await getCMSPage(['artwork','process','sketches'])).id, 2)
  assert.equal((await getCMSPage(['process'])).id, 5)
  assert.equal(await getCMSPage(['draft-work','process']), null)
  assert.equal(await getCMSPage(['draft-work','process','secret']), null)
  assert.equal(await getCMSPage(['artwork']), null)
  assert.equal(JSON.stringify((await getPublicCMSPages()).map(doc => doc.id)), '[1,2,5]')
  assert.equal(JSON.stringify((await getPublicProjectPages(10)).map(doc => doc.id)), '[1]')
  assert.equal((await getPublicProjectPages(11)).length, 0)
  const {Pages} = load('../collections/Pages.ts', {'./access': access, './Projects': {seoFields: []}, '../lib/project-url': projectURLs})
  const req = {payload, context: {}}
  const hook = Pages.hooks.beforeValidate[0]
  await assert.rejects(hook({data: {slug: 'process', project: 10}, req}), /already exists/)
  await assert.rejects(hook({data: {slug: 'other', project: 10, parent: 1}, req}), /either/)
  assert.equal((await hook({data: {title: 'Process', project: 10}, req})).slug, 'process-2')
  assert.equal((await hook({data: {slug: 'process', project: 12}, req})).slug, 'process')
  const read = Pages.hooks.afterRead[0]
  const page = await read({doc: docs[1], req, context: {}})
  assert.equal(JSON.stringify(page.breadcrumbs.map(crumb => crumb.url)), '["/artwork","/artwork/process","/artwork/process/sketches"]')
  projects[0].slug = 'new-artwork'
  assert.equal((await read({doc: docs[1], req, context: {}})).breadcrumbs.at(-1).url, '/new-artwork/process/sketches')
  const {Projects} = load('../collections/Projects.ts', {'./access': access, '../lib/project-url': projectURLs})
  await assert.rejects(Projects.hooks.beforeDelete[0]({id: 10, req}), /Move or delete/)
})

test('hierarchy rejects cycles, duplicate siblings and reserved roots but permits matching slugs under different parents', async () => {
  const docs = [
    { id: 1, slug: 'services' },
    { id: 2, slug: 'illustration', parent: 1 },
    { id: 3, slug: 'about' },
  ]
  const { Pages } = load('../collections/Pages.ts', { './access': access, './Projects': { seoFields: [] }, '../lib/project-url': projectURLs, '../lib/cms-content': content })
  const hook = Pages.hooks.beforeValidate[0]
  const req = { payload: mockPayload(docs) }
  await assert.rejects(hook({ data: { parent: 2, slug: 'services' }, originalDoc: docs[0], req }), /ancestor/)
  await assert.rejects(hook({ data: { parent: 1, slug: 'illustration' }, req }), /already exists/)
  await assert.rejects(hook({ data: { slug: 'services' }, req }), /already exists/)
  await assert.rejects(hook({ data: { slug: 'cms' }, req }), /reserved/)
  assert.equal((await hook({ data: { parent: 3, slug: 'illustration' }, req })).parent, 3)
})

test('Payload cutover redirects legacy admin and retires legacy APIs while keeping CMS API accessible', async () => {
  const output = ts.transpileModule(readFileSync(new URL('../proxy.ts', import.meta.url), 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS },
  }).outputText
  const module = { exports: {} }
  vm.runInNewContext(output, { exports: module.exports, URL, TextEncoder, process: { env: { CMS_ENABLED: '1' } },
    require(id) {
      if (id === 'jose') return {}
      return { NextResponse: { next: () => 'next', redirect: url => url.pathname, json: (_, options) => options.status } }
    } })
  const { proxy } = module.exports
  assert.equal(await proxy({ nextUrl: { pathname: '/admin/dashboard' }, url: 'https://example.com/admin/dashboard' }), '/cms')
  assert.equal(await proxy({ nextUrl: { pathname: '/api/upload' } }), 410)
  assert.equal(await proxy({ nextUrl: { pathname: '/api/cms/cms-projects' } }), 'next')
})


const projectURLs = load('../lib/project-url.ts')

test('slug generation handles punctuation and accents with a slug fallback for legacy content', () => {
  assert.equal(projectURLs.slugFromTitle('Café & Sunset Hues!'), 'cafe-sunset-hues')
  assert.equal(projectURLs.slugFromTitle('✨'), 'project')
  assert.equal(projectURLs.projectURL({ id: 7, slug: 'sunset-hues' }), '/sunset-hues')
  assert.equal(projectURLs.projectURL({ id: 7, title: 'Sunset Hues' }), '/sunset-hues-7')
})

test('project slugs stay stable and avoid project, page and reserved route collisions', async () => {
  const { Projects } = load('../collections/Projects.ts', {
    './access': access, '../lib/project-url': projectURLs,
  })
  const hook = Projects.hooks.beforeValidate[0]
  const docs = {
    'cms-projects': [{ id: 1, slug: 'sunset-hues' }],
    pages: [{ id: 2, slug: 'sunset-hues-2' }, { id: 3, slug: 'about' }],
  }
  const req = { payload: { async find(args) {
    return { docs: docs[args.collection].filter(doc => matches(doc, args.where)) }
  } } }
  assert.equal((await hook({ data: { title: 'Sunset Hues' }, req })).slug, 'sunset-hues-3')
  assert.equal((await hook({ data: { title: 'Changed title' }, originalDoc: docs['cms-projects'][0], req })).slug, 'sunset-hues')
  for (const slug of ['cms', 'about', 'sunset-hues']) {
    await assert.rejects(hook({ data: { title: 'Title', slug }, req }), /reserved or already used/)
  }
  const { Pages } = load('../collections/Pages.ts', { './access': access, './Projects': { seoFields: [] }, '../lib/project-url': projectURLs, '../lib/cms-content': content })
  await assert.rejects(Pages.hooks.beforeValidate[0]({ data: { slug: 'sunset-hues' }, req }), /already used by a project/)
})

test('slug lookup only returns published projects and retains the slug in the adapter', async () => {
  const records = [
    { id: 1, slug: 'sunset-hues', published: true, createdAt: '2025-01-01', updatedAt: '2025-01-01' },
    { id: 2, slug: 'draft', published: false },
  ]
  const { getCMSProjectBySlug } = load('../lib/cms-projects.ts', {
    './cms': { getCMS: async () => ({ async find(args) {
      assert.equal(args.overrideAccess, false)
      return { docs: records.filter(doc => doc.published && matches(doc, args.where)) }
    } }) },
  })
  assert.equal((await getCMSProjectBySlug('sunset-hues')).slug, 'sunset-hues')
  assert.equal(await getCMSProjectBySlug('draft'), null)
  assert.equal(await getCMSProjectBySlug('missing'), null)
})

test('text-only blog posts generate stable URLs and public reads exclude drafts', async () => {
  const { BlogPosts } = load('../collections/BlogPosts.ts', {
    './access': access, './Projects': { seoFields: [] }, '../lib/project-url': projectURLs,
  })
  assert.equal(BlogPosts.fields.some(field => field.type === 'upload'), false)
  assert.equal(BlogPosts.access.create({ req: {} }), false)
  assert.equal(JSON.stringify(BlogPosts.access.read({ req: {} })), '{"published":{"equals":true}}')
  const stored = [{ id: 1, title: 'First note', slug: 'first-note', published: true, content: content.textToRichText('Body') },
    { id: 2, title: 'Draft', slug: 'draft', published: false, content: content.textToRichText('Hidden') }]
  const req = { payload: { async find({ where }) { return { docs: stored.filter(doc => matches(doc, where)) } } } }
  const hook = BlogPosts.hooks.beforeValidate[0]
  assert.equal((await hook({ data: { title: 'First note' }, req })).slug, 'first-note-2')
  assert.equal((await hook({ data: { title: 'Renamed' }, originalDoc: stored[0], req })).slug, 'first-note')
  const body = BlogPosts.fields.find(field => field.type === 'tabs').tabs[0].fields.find(field => field.name === 'content')
  assert.equal(content.richTextToText(body.hooks.beforeValidate[0]({ value: 'Just words' })), 'Just words')
  const { getPublishedBlogPosts, getPublishedBlogPost } = load('../lib/blog.ts', {
    './cms': { cmsEnabled: () => true, getCMS: async () => ({ async find(args) {
      assert.equal(args.overrideAccess, false)
      assert.equal(args.collection, 'blog-posts')
      return { docs: stored.filter(doc => matches(doc, args.where)) }
    } }) },
  })
  assert.equal((await getPublishedBlogPosts()).length, 1)
  assert.equal((await getPublishedBlogPost('first-note')).title, 'First note')
  assert.equal(await getPublishedBlogPost('draft'), null)
})

test('pages generate available slugs, keep URLs stable on title edits, and accept text content', async () => {
  const docs = [{ id: 1, title: 'About', slug: 'about' }, { id: 2, slug: 'about-2' }]
  const { Pages } = load('../collections/Pages.ts', { './access': access, './Projects': { seoFields: [] }, '../lib/project-url': projectURLs, '../lib/cms-content': content })
  const hook = Pages.hooks.beforeValidate[0]
  const req = { payload: mockPayload(docs) }
  assert.equal((await hook({ data: { title: 'About' }, req })).slug, 'about-3')
  assert.equal((await hook({ data: { title: 'New title' }, originalDoc: docs[0], req })).slug, 'about')
  assert.equal((await hook({ data: { title: 'CMS' }, req })).slug, 'cms-2')
  assert.equal((await hook({ data: { title: 'About', parent: 1 }, req })).slug, 'about')
  const field = Pages.fields.find(field => field.type === 'tabs').tabs[0].fields.find(field => field.name === 'content')
  const rich = field.hooks.beforeValidate[0]({ value: 'First line\nSecond line\n\nSecond paragraph' })
  assert.equal(rich.root.children.length, 2)
  assert.equal(rich.root.children[0].children[1].type, 'linebreak')
  assert.equal(JSON.stringify(field.hooks.beforeValidate[0]({ value: rich })), JSON.stringify(rich), 'existing rich text formatting remains intact')
  const schema = field.typescriptSchema[0]({jsonSchema: {type: 'object'}})
  assert.equal(schema.oneOf[1].type, 'string', 'MCP schema advertises plain-text input')
})
