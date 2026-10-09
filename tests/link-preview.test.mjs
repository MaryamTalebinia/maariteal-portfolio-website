import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import vm from 'node:vm'
import ts from 'typescript'
import { createRequire } from 'node:module'

const require = createRequire(import.meta.url)
const imageSource = readFileSync(new URL('../app/opengraph-image.tsx', import.meta.url), 'utf8')
const compiled = ts.transpileModule(imageSource, { compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX } }).outputText
const imageModule = { exports: {} }
vm.runInNewContext(compiled, { exports: imageModule.exports, process, require: id => id === 'next/og' ? { ImageResponse: class { constructor(tree, options) { this.tree = tree; this.options = options } } } : require(id) })

test('preview card matches editorial paper and approved roles with bundled project artwork', async () => {
  const card = await imageModule.exports.default()
  const text = JSON.stringify(card.tree)
  assert.equal(imageModule.exports.alt, 'Maariteal | Art Director, AI Designer & Brand Designer')
  assert.equal(card.options.width, 1200)
  assert.equal(card.options.height, 630)
  assert.equal(card.tree.props.style.background, '#eeeee9')
  assert.equal(card.tree.props.style.color, '#11110f')
  for (const phrase of ['MAARITEAL', 'Art Director, AI Designer', '& Brand Designer', 'Independent practitioner']) assert.ok(text.includes(phrase))
  assert.doesNotMatch(text, /gradient|clipPath|Georgia|🐎|🐴/)
  assert.match(text, /data:image\/jpeg;base64,/)
  assert.match(text, /Sunset Hues Portrait/)
})

const title = 'Maariteal | Art Director, AI Designer & Brand Designer'
const description = 'Independent art director, AI designer, and brand designer creating distinctive visual identities, campaign imagery, and brand worlds.'
const source = readFileSync(new URL('../app/(frontend)/layout.tsx', import.meta.url), 'utf8')
const ast = ts.createSourceFile('layout.tsx', source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX)
const declaration = ast.statements.flatMap(s => ts.isVariableStatement(s) ? [...s.declarationList.declarations] : []).find(d => d.name.getText(ast) === 'metadata')
const metadata = vm.runInNewContext(`(${declaration.initializer.getText(ast)})`, { URL, SITE_URL: 'https://maariteal.com', process: { env: {} } })

test('social preview uses the approved independent positioning on both platforms', () => {
  for (const social of [metadata.openGraph, metadata.twitter]) {
    assert.equal(social.title, title)
    assert.equal(social.description, description)
    assert.doesNotMatch(social.title + social.description, /studio|based in|Tehran|🐎|🐴/i)
  }
  assert.equal(metadata.twitter.card, 'summary_large_image')
  assert.equal(metadata.openGraph.images[0].alt, title)
})
