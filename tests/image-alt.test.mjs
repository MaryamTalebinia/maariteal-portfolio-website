import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import ts from 'typescript'
const path = new URL('../lib/image-alt.ts', import.meta.url)
const { resolveImageAlt } = existsSync(path)
  ? await import(`data:text/javascript;base64,${Buffer.from(ts.transpileModule(readFileSync(path, 'utf8').replace('import reviewedImageAlts from "./reviewed-image-alts.json"', `const reviewedImageAlts = ${readFileSync(new URL('../lib/reviewed-image-alts.json', import.meta.url), 'utf8')}`), { compilerOptions: { module: ts.ModuleKind.ESNext } }).outputText).toString('base64')}`)
  : { resolveImageAlt: () => '' }

test('reviewed descriptions fill missing or whitespace-only authored alt', () => {
  const src = 'https://s7pjde2xhvzkjg8d.public.blob.vercel-storage.com/photo_2025-11-13%2019.07.09.jpeg'
  assert.match(resolveImageAlt({title: 'Sunset Hues Portrait', images: [{image_url: src, alt_text: '  '}]}, src), /red-haired person/)
  assert.equal(resolveImageAlt({title: 'Sunset Hues Portrait', images: [{image_url: src, alt_text: 'Author’s own words'}]}, src), 'Author’s own words')
})

test('unreviewed images use context without inventing visual detail', () => {
  assert.equal(resolveImageAlt({title: 'New project', images: []}, '/new.jpg'), 'New project — artwork')
})

test('authored image descriptions survive on cover and gallery images', () => {
  assert.equal(resolveImageAlt({title: 'Project', images: [{image_url: '/one.jpg', alt_text: '  A carefully authored description.  '}]}, '/one.jpg'), 'A carefully authored description.')
})
