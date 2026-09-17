import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const source = readFileSync(new URL('../components/editorial-portfolio.tsx', import.meta.url), 'utf8')

test('intro identifies Maariteal as an independent practitioner, not a studio', () => {
  assert.ok(source.includes('I’m Maariteal, an independent art director, AI designer, and brand designer.'))
  assert.ok(source.includes('I help brands define their visual identity'))
  assert.ok(source.includes('Distinctive identities.'))
  assert.ok(source.includes('Compelling imagery.'))
  assert.ok(source.includes('Start a project'))
  assert.ok(source.includes('Have a brand to shape or a campaign to create?'))
  assert.doesNotMatch(source, /WHERE CREATIVITY|MEETS OPPORTUNITY|disciplines\[/)
  assert.match(source, /id="portfolio-intro"/)
  assert.match(source, /text-base md:text-lg/)
  assert.ok(source.indexOf('id="portfolio-intro"') > source.indexOf('</h1>'))
  assert.ok(source.indexOf('id="portfolio-intro"') < source.indexOf('className="group/strip'))
  assert.doesNotMatch(source, /CREATIVE DIRECTION STUDIO/)
})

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
