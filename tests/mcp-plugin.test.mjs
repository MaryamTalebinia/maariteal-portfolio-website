import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import vm from 'node:vm'
import ts from 'typescript'

function load(file, deps) {
  const module = { exports: {} }
  vm.runInNewContext(ts.transpileModule(readFileSync(new URL(file, import.meta.url), 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText, { exports: module.exports, Headers, Request, Response, Promise, Set, Object, require(id) {
    if (id in deps) return deps[id]
    throw new Error(`Unexpected dependency: ${id}`)
  } })
  return module.exports
}

class UnauthorizedError extends Error {}
const loadOptions = authenticateMCP => load('../lib/mcp/plugin.ts', {
  payload: { UnauthorizedError }, './oauth': { authenticateMCP },
  './upload-media': { uploadMedia: async () => ({}), uploadMediaParameters: {} },
}).officialMCPOptions

test('official plugin maps OAuth scopes to operations without enabling other collections', async () => {
  const user = { id: 4, collection: 'cms-users' }
  const payload = {}
  let scopes = ['posts:read']
  const options = loadOptions(async (req, existing) => {
    assert.equal(req.payload, existing)
    return { user, scopes }
  })
  const resolve = () => options.overrideAuth({ payload }, () => { throw new Error('OAuth must not consult API keys') })
  let settings = await resolve()
  assert.equal(settings.user, user)
  assert.equal(settings.cmsProjects.find, true)
  assert.equal(settings.cmsProjects.create, false)
  assert.equal(settings.cmsProjects.update, false)
  assert.equal(settings.cmsProjects.delete, false)
  assert.equal(settings.blogPosts.find, false)
  assert.equal(settings.blogPosts.create, false)
  assert.equal(settings.cmsMedia.find, true)
  assert.equal(settings['payload-mcp-tool'].uploadMedia, false)
  assert.equal(settings.pages.find, false)
  scopes = ['posts:write', 'posts:delete', 'pages:read', 'pages:write']
  settings = await resolve()
  assert.equal(settings.cmsProjects.create, true)
  assert.equal(settings.cmsProjects.update, true)
  assert.equal(settings.cmsProjects.delete, true)
  assert.equal(settings.pages.find, true)
  assert.equal(settings.pages.create, true)
  assert.equal(settings.pages.delete, false)
  assert.equal(settings.cmsMedia.create, false)
  assert.equal(settings['payload-mcp-tool'].uploadMedia, true)
  assert.equal(settings.blogPosts.find, false)
  scopes = ['blog:read', 'blog:write', 'blog:delete']
  settings = await resolve()
  assert.equal(settings.blogPosts.find, true)
  assert.equal(settings.blogPosts.create, true)
  assert.equal(settings.blogPosts.update, true)
  assert.equal(settings.blogPosts.delete, true)
  assert.equal(settings.cmsProjects.find, false)
  assert.equal(settings.pages.find, false)
  assert.equal(settings['payload-mcp-tool'].uploadMedia, false)
  assert.equal(options.mcp.tools[0].name, 'uploadMedia')
  assert.deepEqual(Object.keys(options.collections).sort(), ['blog-posts', 'cms-media', 'cms-projects', 'pages'])
  assert.equal(options.mcp.handlerOptions.basePath, '/api/cms')
})

test('native API-key permissions retain their owner and are limited to configured operations', async () => {
  const options = loadOptions(async () => null)
  const user = { id: 8, collection: 'cms-users' }
  const settings = await options.overrideAuth({}, async () => ({ user, cmsProjects: { find: true, create: false, delete: true }, blogPosts: { find: true, create: true, delete: false }, pages: { find: true, delete: true }, cmsMedia: { find: true, create: true }, auth: { login: true }, config: { update: true }, custom: { bypass: true } }))
  assert.equal(settings.user, user)
  assert.equal(settings.cmsProjects.find, true)
  assert.equal(settings.cmsProjects.create, false)
  assert.equal(settings.cmsProjects.delete, true)
  assert.equal(settings.blogPosts.find, true)
  assert.equal(settings.blogPosts.create, true)
  assert.equal(settings.blogPosts.delete, false)
  assert.equal(settings.pages.delete, false)
  assert.equal(settings.cmsMedia.create, false)
  assert.equal(settings['payload-mcp-tool'].uploadMedia, false)
  const writable = await options.overrideAuth({}, async () => ({ user, cmsProjects: { create: true } }))
  assert.equal(writable['payload-mcp-tool'].uploadMedia, true)
  const collection = options.overrideApiKeyCollection({ fields: [{ type: 'collapsible', label: 'Tools', fields: [] }, { type: 'text', name: 'label' }] })
  assert.deepEqual(collection.fields, [{ type: 'text', name: 'label' }])
  assert.equal(settings.auth, undefined)
  assert.equal(settings.config, undefined)
  assert.equal(settings.custom, undefined)
  await assert.rejects(options.overrideAuth({}, async () => ({ user: { id: 8, collection: 'payload-mcp-api-keys' } })), UnauthorizedError)
  await assert.rejects(options.overrideAuth({}, async () => { throw new UnauthorizedError() }), UnauthorizedError)
})

test('MCP requests delegate to Payload REST; unauthorized responses retain OAuth discovery', async () => {
  const calls = []
  let authorized = true
  const delegate = method => () => async (request, context) => {
    calls.push({ method, request, params: await context.params })
    return Response.json(authorized ? { official: true } : { error: 'unauthorized' }, { status: authorized ? 200 : 401 })
  }
  const { handleMCP } = load('../lib/mcp/server.ts', {
    '@payload-config': {}, '@payloadcms/next/routes': { REST_GET: delegate('GET'), REST_POST: delegate('POST') },
    './oauth': { mcpEnabled: () => true, mcpUnauthorized: () => new Response(null, { status: 401, headers: { 'WWW-Authenticate': 'Bearer resource_metadata="https://cms.example/.well-known/oauth-protected-resource/api/cms/mcp"' } }), oauthJSON: (data, status) => Response.json(data, { status }), oauthOptions: () => new Response(null, { status: 204 }) },
    './security': { oauthURLs: () => ({ origin: 'https://cms.example' }) },
  })
  const request = new Request('https://cms.example/api/cms/mcp', { method: 'POST' })
  const response = await handleMCP(request)
  assert.equal((await response.json()).official, true)
  assert.equal(response.headers.get('cache-control'), 'no-store')
  assert.equal(calls[0].request, request)
  assert.equal(calls[0].params.slug[0], 'mcp')
  authorized = false
  const denied = await handleMCP(request)
  assert.equal(denied.status, 401)
  assert.ok(denied.headers.get('www-authenticate').includes('resource_metadata='))
  assert.equal((await handleMCP(new Request(request.url, { method: 'POST', headers: { origin: 'https://evil.example' } }))).status, 403)
  assert.equal((await handleMCP(new Request(request.url, { method: 'DELETE' }))).status, 405)
})

test('MCP tool listing marks uploadMedia as accepting ChatGPT file attachments', async () => {
  const listing = { jsonrpc: '2.0', id: 1, result: { tools: [
    { name: 'uploadMedia', inputSchema: { type: 'object' } },
    { name: 'listProjects', inputSchema: { type: 'object' } },
  ] } }
  const { handleMCP } = load('../lib/mcp/server.ts', {
    '@payload-config': {},
    '@payloadcms/next/routes': {
      REST_GET: () => async () => Response.json({}),
      REST_POST: () => async () => new Response(`event: message\ndata: ${JSON.stringify(listing)}\n\n`, { headers: { 'content-type': 'text/event-stream' } }),
    },
    './oauth': { mcpEnabled: () => true, mcpUnauthorized: () => new Response(null, { status: 401 }), oauthJSON: (data, status) => Response.json(data, { status }), oauthOptions: () => new Response(null, { status: 204 }) },
    './security': { oauthURLs: () => ({ origin: 'https://cms.example' }) },
  })
  const request = new Request('https://cms.example/api/cms/mcp', { method: 'POST', body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/list' }) })
  const response = await handleMCP(request)
  const result = JSON.parse((await response.text()).split('\n').find(line => line.startsWith('data: ')).slice(6))
  assert.deepEqual(result.result.tools[0]._meta['openai/fileParams'], ['file'])
  assert.equal(result.result.tools[1]._meta, undefined)
})
