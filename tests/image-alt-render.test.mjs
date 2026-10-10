import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, existsSync } from 'node:fs'
import { createRequire } from 'node:module'
import { resolve, dirname } from 'node:path'
import ts from 'typescript'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
const root = new URL('..', import.meta.url).pathname
const require = createRequire(import.meta.url)
const { ImageConfigContext } = require('next/dist/shared/lib/image-config-context.shared-runtime')
const { imageConfigDefault } = require('next/dist/shared/lib/image-config')
const config = (await import('../next.config.mjs')).default
const renderWithImages = element => renderToStaticMarkup(React.createElement(ImageConfigContext.Provider, {value:{...imageConfigDefault,...config.images}}, element))
const cache = new Map()
function load(path) {
  if (cache.has(path)) return cache.get(path)
  const output = ts.transpileModule(readFileSync(path, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true } }).outputText
  const module = { exports: {} }
  const localRequire = (specifier) => {
    if (!specifier.startsWith('.') && !specifier.startsWith('@/')) return require(specifier)
    const target = specifier.startsWith('@/') ? resolve(root, specifier.slice(2)) : resolve(dirname(path), specifier)
    if (target.endsWith('.json')) return JSON.parse(readFileSync(target, 'utf8'))
    return load([target, target+'.ts', target+'.tsx'].find(existsSync))
  }
  new Function('require', 'module', 'exports', output)(localRequire, module, module.exports)
  cache.set(path, module.exports)
  return module.exports
}
test('only the first image is eager/high priority and responsive sizes describe actual containers', () => {
 for (const [file, name, props, expected] of [
  ['components/editorial-portfolio.tsx', 'EditorialPortfolio', {projects: [1,2,3,4].map(id => ({id,title:'Project',cover_image:`/${id}.jpg`,images:[]}))}, '(max-width: 767px) clamp(173.27px, 26.65625svh, 213.25px), clamp(213.25px, 30.6546875svh, 319.875px)'],
  ['components/project-image-slider.tsx', 'ProjectImageSlider', {images:['/1.jpg','/2.jpg','/3.jpg','/4.jpg'],title:'Project'}, '(max-width: 767px) calc(85vw - 20.4px), (max-width: 1336px) calc((100vw - 80px) / 3), 418.67px']
 ]) {
  const html = renderWithImages(React.createElement(load(resolve(root,file))[name],props))
  const imgs = html.match(/<img\b[^>]*>/g)
  assert.equal(imgs.length,4)
  assert.ok(imgs[0].includes('fetchPriority="high"'), 'first image explicitly high priority')
  assert.ok(!imgs[0].includes('loading="lazy"'))
  for (const img of imgs.slice(1)) { assert.ok(img.includes('loading="lazy"')); assert.ok(!img.includes('fetchPriority="high"')) }
  for (const img of imgs) assert.ok(img.includes(`sizes="${expected}"`))
 }
})
const src = '/cover.jpg'
const description = 'Authored description of the artwork'

test('homepage renders authored cover descriptions instead of project titles', () => {
  const { EditorialPortfolio } = load(resolve(root, 'components/editorial-portfolio.tsx'))
  const html = renderWithImages(React.createElement(EditorialPortfolio, {projects: [{id: 1, title: 'Project title', excerpt: null, cover_image: src, images: [{image_url: src, alt_text: description}]}]}))
  assert.match(html, /alt="Authored description of the artwork"/)
})

test('homepage includes video-only projects and centers play markers on video thumbnails', () => {
  const { EditorialPortfolio } = load(resolve(root, 'components/editorial-portfolio.tsx'))
  const projects = [
    {id: 1, title: 'Image project', cover_image: '/cover.jpg', images: []},
    {id: 2, title: 'Video only', cover_image: null, images: [], youtube_url: 'https://youtu.be/aqz-KE-bpKQ'},
    {id: 3, title: 'Custom video cover', cover_image: '/custom.jpg', images: [], youtube_url: 'https://www.youtube.com/watch?v=aqz-KE-bpKQ'},
    {id: 4, title: 'Gallery video', cover_image: null, images: [{image_url: '/gallery.jpg'}], youtube_url: 'https://www.youtube.com/shorts/aqz-KE-bpKQ'},
    {id: 5, title: 'Invalid video', cover_image: null, images: [], youtube_url: 'https://example.com/video'},
  ]
  const html = renderWithImages(React.createElement(EditorialPortfolio, {projects}))
  assert.equal((html.match(/<img /g) || []).length, 4)
  assert.equal((html.match(/data-video-play-icon/g) || []).length, 3)
  assert.match(html, /img.youtube.com%2Fvi%2Faqz-KE-bpKQ%2Fhqdefault.jpg/)
  assert.match(html, /alt="Video only — video thumbnail"/)
  assert.match(html, /aria-label="Open Custom video cover video"/)
  assert.match(html, /%2Fcustom.jpg/)
  assert.match(html, /%2Fgallery.jpg/)
  assert.match(html, /aria-label="Open Invalid video"/)
  assert.match(html, /<h2[^>]*>Invalid video<\/h2>/)
  assert.match(html, /data-video-play-icon[^>]*absolute inset-0 flex items-center justify-center/)
})

test('deduplicated project slider renders URL-matched descriptions', () => {
  const { ProjectImageSlider } = load(resolve(root, 'components/project-image-slider.tsx'))
  const html = renderWithImages(React.createElement(ProjectImageSlider, {images: [src, src, '/second.jpg'], title: 'Project title', imageAlts: {[src]: description, '/second.jpg': 'Second artwork'}}))
  assert.match(html, /alt="Authored description of the artwork"/)
  assert.match(html, /alt="Second artwork"/)
  assert.equal((html.match(/<img /g)||[]).length, 2)
})

test('all reviewed descriptions resolve and render across homepage and gallery', () => {
  const { EditorialPortfolio } = load(resolve(root, 'components/editorial-portfolio.tsx'))
  const { ProjectImageSlider } = load(resolve(root, 'components/project-image-slider.tsx'))
  const { resolveImageAlt } = load(resolve(root, 'lib/image-alt.ts'))
  const coverage = JSON.parse(readFileSync(resolve(root, 'docs/image-alt-coverage.json'), 'utf8'))
  for (const project of coverage.projects) {
    const model = {...project, cover_image: project.images[0].url, excerpt: null, images: project.images.map(i => ({image_url:i.url}))}
    const imageAlts = Object.fromEntries(project.images.map(i => [i.url, resolveImageAlt(model, i.url)]))
    for (const image of project.images) assert.equal(imageAlts[image.url], image.description)
    const home = renderWithImages(React.createElement(EditorialPortfolio, {projects:[model]}))
    const gallery = renderWithImages(React.createElement(ProjectImageSlider, {images:project.images.map(i=>i.url), title:project.title, imageAlts}))
    const encoded = text => text.replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll("'",'&#x27;').replaceAll('<','&lt;').replaceAll('>','&gt;')
    assert.ok(home.includes(`alt="${encoded(project.images[0].description)}"`))
    for (const image of project.images) assert.ok(gallery.includes(`alt="${encoded(image.description)}"`))
  }
})

test('lightbox uses the current URL description after navigation', () => {
  const { ImageLightbox } = load(resolve(root, 'components/image-lightbox.tsx'))
  for (const index of [0,1]) {
    const html = renderWithImages(React.createElement(ImageLightbox, {images: [src, '/second.jpg'], currentIndex: index, imageAlts: {[src]: description, '/second.jpg': 'Second artwork'}, onClose() {}, onNavigate() {}}))
    assert.ok(html.includes(`alt="${index === 0 ? description : 'Second artwork'}"`))
  }
})
