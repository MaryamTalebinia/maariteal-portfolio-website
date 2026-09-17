import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import ts from 'typescript'

const path = new URL('../lib/project-display-text.ts', import.meta.url)
const module = existsSync(path)
  ? await import(`data:text/javascript;base64,${Buffer.from(ts.transpileModule(readFileSync(path, 'utf8'), { compilerOptions: { module: ts.ModuleKind.ESNext } }).outputText).toString('base64')}`)
  : { projectDisplayText: (text) => text }
const { projectDisplayText } = module

test('prose preserves paragraphs and treats asides, continuations and numbered labels contextually', () => {
  const input = 'Organic beauty — exploring fragility.\n\nOrganic forms — flowers, fruits, and pastries — rendered in cinematic realism:\n\t1.\tPorcelain Blossoms — ceramic peonies.\nAI-generated blue-and-white porcelain. See https://example.com/a—b'
  assert.equal(projectDisplayText(input), 'Organic beauty, exploring fragility.\n\nOrganic forms (flowers, fruits, and pastries) rendered in cinematic realism:\n\t1.\tPorcelain Blossoms: ceramic peonies.\nAI-generated blue-and-white porcelain. See https://example.com/a—b')
  assert.equal(projectDisplayText('Color – from hair to sweater – invites you in.'), 'Color (from hair to sweater) invites you in.')
  assert.equal(projectDisplayText(''), '')
  assert.equal(projectDisplayText('Already clean: still-life.'), 'Already clean: still-life.')
})

test('project title separators become colons without changing hyphens or URLs', () => {
  assert.equal(projectDisplayText('Porcelain Dreams — AI Still Life Series', 'title'), 'Porcelain Dreams: AI Still Life Series')
  assert.equal(projectDisplayText('Dreamy Creature Collection – AI-generated Illustrations', 'title'), 'Dreamy Creature Collection: AI-generated Illustrations')
  assert.equal(projectDisplayText('Work — https://example.com/a—b?q=c–d', 'title'), 'Work: https://example.com/a—b?q=c–d')
})
