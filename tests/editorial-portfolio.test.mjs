import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const source = readFileSync(new URL('../components/editorial-portfolio.tsx', import.meta.url), 'utf8')

test('all hero images fill the same portrait frame with centered cropping', () => {
  assert.match(source, /aspectRatio: "853 \/ 1280"/)
  assert.match(source, /object-cover object-center/)
  assert.doesNotMatch(source, /object-contain|group-hover:scale/)
})

test('taller responsive strip retains horizontal scrolling and keeps copy/socials in flow', () => {
  assert.match(source, /h-\[clamp\(260px,40svh,320px\)\]/)
  assert.match(source, /md:h-\[clamp\(320px,46svh,480px\)\]/)
  assert.match(source, /snap-x snap-mandatory overflow-x-auto overflow-y-hidden/)
  assert.doesNotMatch(source, /md:absolute|absolute bottom-5/)
  assert.match(source, /<SocialLinks className="relative/)
  assert.match(source, /heroProjects\.map/)
  assert.match(source, /href=\{`\/posts\/\$\{project.id\}`\}/)
})
