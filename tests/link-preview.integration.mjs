// Run against a local production build with PORTFOLIO_PREVIEW_FALLBACK=1.
// BASE_URL=http://127.0.0.1:3217 node --test tests/link-preview.integration.mjs
import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'

const base = process.env.BASE_URL || 'http://127.0.0.1:3217'
const title = 'Maariteal | Art Director, AI Designer & Brand Designer'
const description = 'Independent art director, AI designer, and brand designer creating distinctive visual identities, campaign imagery, and brand worlds.'
async function tags(path) {
  const response = await fetch(new URL(path, base), { headers: { 'User-Agent': 'Twitterbot/1.0' } })
  assert.equal(response.status, 200)
  const html = await response.text()
  return Object.fromEntries([...html.matchAll(/<meta (?:property|name)="([^"]+)" content="([^"]*)"/g)].map(([, key, value]) => [key, value.replaceAll('&amp;', '&')]))
}

test('rendered homepage exposes approved OG and Twitter metadata', async () => {
  const meta = await tags('/')
  for (const platform of ['og', 'twitter']) {
    assert.equal(meta[`${platform}:title`], title)
    assert.equal(meta[`${platform}:description`], description)
    assert.equal(new URL(meta[`${platform}:image`]).pathname, '/opengraph-image')
  }
  assert.equal(meta['og:image:alt'], title)
})

test('actual generated route returns a 1200x630 PNG', async () => {
  const response = await fetch(new URL('/opengraph-image', base))
  assert.equal(response.status, 200)
  assert.match(response.headers.get('content-type'), /image\/png/)
  const png = Buffer.from(await response.arrayBuffer())
  assert.equal(png.subarray(0, 8).toString('hex'), '89504e470d0a1a0a')
  assert.equal(png.readUInt32BE(16), 1200)
  assert.equal(png.readUInt32BE(20), 630)
  if (process.env.ARTIFACT_DIR) {
    await mkdir(process.env.ARTIFACT_DIR, { recursive: true })
    await writeFile(join(process.env.ARTIFACT_DIR, 'maariteal-homepage-preview.png'), png)
  }
})

test('project-specific social cards retain their own cover instead of homepage image', async () => {
  const meta = await tags(process.env.PROJECT_PATH || '/dorsa-1')
  const cover = 'https://picsum.photos/seed/maariteal-fashion-01/900/1200'
  assert.equal(meta['og:image'], cover)
  assert.equal(meta['twitter:image'], cover)
  assert.equal(meta['og:title'], 'DORSA')
  assert.equal(meta['twitter:title'], 'DORSA')
})


test('removed numbered project routes return 404 without redirecting', async () => {
  for (const path of ['/posts/1', '/posts/7', '/www.maariteal.com/posts/1']) {
    const response = await fetch(new URL(path, base), { redirect: 'manual' })
    assert.equal(response.status, 404)
    assert.equal(response.headers.get('location'), null)
  }
})
