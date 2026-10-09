import test from 'node:test'
import assert from 'node:assert/strict'
import config from '../next.config.mjs'
import { readFileSync } from 'node:fs'
const page = readFileSync(new URL('../components/project-page.tsx', import.meta.url), 'utf8')
test('project content has a main landmark outside its article', () => {
 assert.match(page, /<main>\s*<article/)
 assert.match(page, /<\/article>\s*<\/main>/)
})
test('small project labels meet AA contrast without changing copy', () => {
 assert.doesNotMatch(page, /text-ink\/55/)
 assert.match(page, /text-ink\/60/)
 const bg = [238,238,233], ink = [17,17,15]
 const lum = rgb => rgb.map(v => v/255).map(v => v <= .04045 ? v/12.92 : ((v+.055)/1.055)**2.4).reduce((s,v,i) => s + v*[.2126,.7152,.0722][i],0)
 const fg = bg.map((v,i) => .6*ink[i]+.4*v)
 assert.ok((lum(bg)+.05)/(lum(fg)+.05) >= 4.5)
})

test('CSP permits GA script and collection on explicitly named Google hosts only', async () => {
 const headers = await config.headers()
 const csp = headers[0].headers.find(h => h.key === 'Content-Security-Policy').value
 const directives = Object.fromEntries(csp.split('; ').map(s => { const [k,...v] = s.split(' '); return [k,v] }))
 assert.ok(directives['script-src'].includes('https://www.googletagmanager.com'))
 for (const host of ['https://www.google-analytics.com','https://region1.google-analytics.com']) assert.ok(directives['connect-src'].includes(host))
 assert.deepEqual(directives['default-src'], ["'self'"])
 assert.deepEqual(directives['object-src'], ["'none'"])
 for (const values of Object.values(directives)) assert.ok(!values.some(v => v.includes('*.google') || v === '*'))
})
