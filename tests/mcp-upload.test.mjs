import test from 'node:test'
import assert from 'node:assert/strict'
import { uploadMedia } from '../lib/mcp/upload-media.ts'

const png = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAAAAAA6fptVAAAACklEQVR4nGMAAQAABQABDQottAAAAABJRU5ErkJggg=='

test('uploadMedia saves validated image bytes with the MCP user and returns a reusable media ID', async () => {
  const user = { id: 4, collection: 'cms-users' }
  let createArgs
  const req = { user, payload: { create: async args => {
    createArgs = args
    return { id: 42, url: 'https://example.com/image.png', filename: 'image.png', mimeType: 'image/png', filesize: 67, alt: 'A small square' }
  } } }
  const result = await uploadMedia({ fileName: '../image.svg', alt: 'A small square', base64: png }, req)
  assert.equal(createArgs.collection, 'cms-media')
  assert.equal(createArgs.req, req)
  assert.equal(createArgs.user, user)
  assert.equal(createArgs.overrideAccess, false)
  assert.equal(createArgs.file.name, 'image.png')
  assert.equal(createArgs.file.mimetype, 'image/png')
  assert.deepEqual(createArgs.file.data, Buffer.from(png, 'base64'))
  assert.equal(JSON.parse(result.content[0].text).id, 42)
})

test('uploadMedia rejects malformed, oversized, unsupported, and unauthenticated inputs', async () => {
  const req = { user: { id: 4, collection: 'cms-users' }, payload: { create: async () => { throw new Error('must not create') } } }
  const args = { fileName: 'image.png', alt: 'Description', base64: png }
  await assert.rejects(uploadMedia({ ...args, base64: 'not base64!' }, req), /valid base64/)
  await assert.rejects(uploadMedia({ ...args, base64: Buffer.alloc(3 * 1024 * 1024 + 1).toString('base64') }, req), /3 MiB/)
  await assert.rejects(uploadMedia({ ...args, base64: Buffer.from('<svg></svg>').toString('base64') }, req), /valid JPEG/)
  await assert.rejects(uploadMedia(args, { ...req, user: null }), /CMS sign-in/)
})
