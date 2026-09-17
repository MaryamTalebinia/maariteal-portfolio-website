import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
const source = readFileSync(new URL('../app/posts/[id]/page.tsx', import.meta.url), 'utf8')

test('project typography is restrained and dates are readable semantic time elements', () => {
  assert.match(source, /text-\[clamp\(2rem,4vw,4rem\)\]/)
  assert.match(source, /text-sm leading-relaxed text-ink md:text-base/)
  assert.match(source, /<time[^>]*dateTime=\{post.created_at.toISOString\(\)\}/)
  assert.doesNotMatch(source, /<time[^>]*dateTime=\{post.updated_at.toISOString\(\)\}/)
  assert.doesNotMatch(source, /<p>Updated/)
  assert.ok(source.indexOf('<h1') < source.indexOf('<time'))
  assert.match(source, /md:text-right/)
  assert.match(source, /text-left font-sans/)
  assert.match(source, /displayTitle.length > 60/)
  assert.match(source, /modifiedTime: post.updated_at.toISOString\(\)/)
  assert.match(source, /text-\[clamp\(1.125rem,1.5vw,1.5rem\)\]/)
  assert.match(source, /text-\[clamp\(1.75rem,3vw,3rem\)\]/)
  assert.match(source, /projectDisplayText\(post.title, "title"\)/)
  assert.match(source, /projectDisplayText\(post.content\)/)
  assert.match(source, /projectDisplayText\(post.excerpt\)/)
})
