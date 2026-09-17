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
const src = '/cover.jpg'
const description = 'Authored description of the artwork'

test('homepage renders authored cover descriptions instead of project titles', () => {
  const { EditorialPortfolio } = load(resolve(root, 'components/editorial-portfolio.tsx'))
  const html = renderWithImages(React.createElement(EditorialPortfolio, {projects: [{id: 1, title: 'Project title', excerpt: null, cover_image: src, images: [{image_url: src, alt_text: description}]}]}))
  assert.match(html, /alt="Authored description of the artwork"/)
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
