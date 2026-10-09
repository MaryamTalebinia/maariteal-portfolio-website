import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
const read = p => JSON.parse(readFileSync(new URL(p, import.meta.url), 'utf8'))
test('every inventoried published artwork has a reviewed URL-bound description', () => {
  const coverage = read('../docs/image-alt-coverage.json')
  const alts = read('../lib/reviewed-image-alts.json')
  const ids = coverage.projects.map(p => p.id).sort((a,b) => a-b)
  assert.deepEqual(ids, coverage.published_project_ids)
  const urls = new Set()
  for (const project of coverage.projects) for (const image of project.images) {
    urls.add(image.url)
    assert.equal(image.visually_reviewed, true)
    assert.equal(alts[image.url], image.description)
    assert.ok(image.description.trim())
  }
  assert.deepEqual([...urls].sort(), Object.keys(alts).sort())
  assert.equal(urls.size, coverage.counts.unique_image_urls)
})
test('project page supplies URL descriptions to the gallery', () => {
  const source = readFileSync(new URL('../components/project-page.tsx', import.meta.url), 'utf8')
  assert.match(source, /imageAlts=\{Object.fromEntries\(allImageUrls.map\(src => \[src, resolveImageAlt\(post, src\)\]\)\)\}/)
})
