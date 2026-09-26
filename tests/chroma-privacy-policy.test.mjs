import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'

const candidate = new URL('../public/chroma/privacy-policy.html', import.meta.url)
const allowedParents = new Map([
  ['html', new Set([null])],
  ['head', new Set(['html'])],
  ['meta', new Set(['head'])],
  ['title', new Set(['head'])],
  ['style', new Set(['head'])],
  ['body', new Set(['html'])],
  ['main', new Set(['body'])],
  ['h1', new Set(['main'])],
  ['h2', new Set(['main'])],
  ['p', new Set(['main'])],
  ['ul', new Set(['main'])],
  ['li', new Set(['ul'])],
  ['a', new Set(['p'])],
])
const allowedAttributes = new Map([
  ['html', new Set(['lang'])],
  ['meta', new Set(['charset', 'name', 'content'])],
  ['a', new Set(['href'])],
])
const allowedHrefs = new Set([
  'mailto:Maariteal@gmail.com',
  'https://www.dataprotectionauthority.be/citizen',
])
const allowedMeta = new Set([
  JSON.stringify({ charset: 'utf-8' }),
  JSON.stringify({ content: 'width=device-width, initial-scale=1', name: 'viewport' }),
  JSON.stringify({ content: 'Chroma Android game privacy policy: local gameplay data, email support, retention, and your rights.', name: 'description' }),
])

function parseAttributes(source, tag) {
  const attributes = {}
  const pattern = /\s+([A-Za-z][A-Za-z0-9:-]*)\s*=\s*(?:"([^"]*)"|'([^']*)')/y
  let offset = 0

  while (offset < source.length) {
    pattern.lastIndex = offset
    const match = pattern.exec(source)
    assert.ok(match, `Malformed or unquoted attribute on <${tag}>: ${source.slice(offset)}`)
    const name = match[1].toLowerCase()
    assert.ok(!Object.hasOwn(attributes, name), `Duplicate ${name} attribute on <${tag}>`)
    assert.ok(allowedAttributes.get(tag)?.has(name), `Attribute ${name} is not allowed on <${tag}>`)
    attributes[name] = match[2] ?? match[3]
    offset = pattern.lastIndex
  }

  return attributes
}

function assertPassiveDocument(html) {
  const stack = []
  const counts = new Map()
  const seenMeta = new Set()
  const rootChildren = []
  const htmlChildren = []
  const bodyChildren = []
  let doctypes = 0
  let offset = 0

  while (offset < html.length) {
    if (html[offset] !== '<') {
      const nextTag = html.indexOf('<', offset)
      const end = nextTag === -1 ? html.length : nextTag
      if (stack.length === 0) assert.equal(html.slice(offset, end).trim(), '', 'Text is not allowed outside <html>')
      offset = end
      continue
    }

    const end = html.indexOf('>', offset + 1)
    assert.notEqual(end, -1, 'Unterminated markup')
    const markup = html.slice(offset, end + 1)

    if (/^<!doctype html>$/i.test(markup)) {
      assert.equal(stack.length, 0, 'DOCTYPE must be outside <html>')
      assert.equal(counts.size, 0, 'DOCTYPE must precede the document element')
      doctypes += 1
      offset = end + 1
      continue
    }

    const closing = /^<\/([A-Za-z][A-Za-z0-9]*)\s*>$/.exec(markup)
    if (closing) {
      const tag = closing[1].toLowerCase()
      assert.equal(stack.pop(), tag, `Unexpected closing tag </${tag}>`)
      offset = end + 1
      continue
    }

    const opening = /^<([A-Za-z][A-Za-z0-9]*)([\s\S]*)>$/.exec(markup)
    assert.ok(opening, `Unsupported markup: ${markup}`)
    const tag = opening[1].toLowerCase()
    assert.ok(allowedParents.has(tag), `Element <${tag}> is not in the passive-document allowlist`)
    assert.ok(!opening[2].trimEnd().endsWith('/'), `Self-closing syntax is not allowed on <${tag}>`)

    const parent = stack.at(-1) ?? null
    assert.ok(allowedParents.get(tag).has(parent), `<${tag}> is not allowed inside ${parent ? `<${parent}>` : 'the document root'}`)
    const attributes = parseAttributes(opening[2], tag)
    counts.set(tag, (counts.get(tag) ?? 0) + 1)

    if (parent === null) rootChildren.push(tag)
    if (parent === 'html') htmlChildren.push(tag)
    if (parent === 'body') bodyChildren.push(tag)

    if (tag === 'html') assert.deepEqual(attributes, { lang: 'en' }, '<html> must declare only lang="en"')
    if (tag === 'a') {
      assert.deepEqual(Object.keys(attributes), ['href'], '<a> must have exactly one href attribute')
      assert.ok(allowedHrefs.has(attributes.href), `Link destination is not allowed: ${attributes.href}`)
    }
    if (tag === 'meta') {
      const normalized = Object.fromEntries(Object.entries(attributes).sort(([a], [b]) => a.localeCompare(b)))
      const metadata = JSON.stringify(normalized)
      assert.ok(allowedMeta.has(metadata), `Metadata is not allowed: ${markup}`)
      assert.ok(!seenMeta.has(metadata), `Metadata must not be duplicated: ${markup}`)
      seenMeta.add(metadata)
    } else if (tag !== 'a') {
      assert.deepEqual(Object.keys(attributes).sort(), [...(allowedAttributes.get(tag) ?? [])].sort(),
        `<${tag}> does not have the required attribute set`)
    }

    if (tag !== 'meta') stack.push(tag)
    offset = end + 1
  }

  assert.deepEqual(stack, [], 'Every element must be closed')
  assert.equal(doctypes, 1, 'Document must have exactly one HTML doctype')
  assert.deepEqual(rootChildren, ['html'], 'Document must have exactly one root <html> element')
  assert.deepEqual(htmlChildren, ['head', 'body'], '<html> must contain one <head> followed by one <body>')
  assert.deepEqual(bodyChildren, ['main'], '<body> must contain exactly one <main>')
  for (const tag of ['html', 'head', 'title', 'style', 'body', 'main', 'h1']) {
    assert.equal(counts.get(tag), 1, `Document must contain exactly one <${tag}>`)
  }
  assert.deepEqual(seenMeta, allowedMeta, 'Document must contain exactly the allowed metadata')
  assert.doesNotMatch(html, /url\s*\(|@import|expression\s*\(|-moz-binding/i, 'CSS must not load or execute external content')
}

test('Chroma privacy policy candidate is a standalone passive public document with required disclosures', () => {
  assert.ok(existsSync(candidate), 'public Chroma privacy policy candidate must exist')
  const html = readFileSync(candidate, 'utf8')
  assertPassiveDocument(html)
  assert.match(html, /<title>Chroma Privacy Policy — Maariteal<\/title>/)
  assert.match(html, /<h1>Chroma Privacy Policy<\/h1>/)
  for (const text of [
    'Maryam Talebi Nia, operating as Maariteal in Belgium',
    'mailto:Maariteal@gmail.com',
    'We delete support correspondence within 90 days after the case is closed',
    'Chroma does not send this gameplay information to us',
    'The game does not include advertising, analytics, or remote crash-reporting services.',
    'Children and families',
    'Belgian Data Protection Authority',
  ]) assert.ok(html.includes(text), `Missing disclosure: ${text}`)
})

const policyBaseUrl = process.env.CHROMA_POLICY_BASE_URL

test('served Chroma privacy policy route exactly matches the candidate', { skip: !policyBaseUrl }, async () => {
  const route = new URL('/chroma/privacy-policy.html', policyBaseUrl)
  const response = await fetch(route, { redirect: 'manual' })

  assert.equal(response.status, 200, `Expected HTTP 200 from ${route}`)
  assert.equal(response.redirected, false, 'Policy route must not redirect')
  assert.equal(response.url, route.href, 'Policy route must not resolve to a different URL')
  assert.match(response.headers.get('content-type') ?? '', /^text\/html(?:\s*;|$)/i, 'Policy route must serve text/html')
  assert.deepEqual(Buffer.from(await response.arrayBuffer()), readFileSync(candidate), 'Served bytes must exactly match the candidate file')
})
