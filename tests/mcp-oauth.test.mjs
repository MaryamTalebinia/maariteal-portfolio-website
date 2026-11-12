import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import vm from 'node:vm'
import ts from 'typescript'
import * as jose from 'jose'
import * as zod from 'zod'
import * as crypto from 'node:crypto'

const env = { MCP_ENABLED: '1', CMS_ENABLED: '1', MCP_OAUTH_ORIGIN: 'https://cms.example.com', PAYLOAD_SECRET: 'test-only-secret-that-is-longer-than-32-characters', NODE_ENV: 'test' }
const base = `${env.MCP_OAUTH_ORIGIN}/api/cms/mcp`
function load(file, deps, environment = env) {
  const module = { exports: {} }
  vm.runInNewContext(ts.transpileModule(readFileSync(new URL(file, import.meta.url), 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true },
  }).outputText, { exports: module.exports, require: id => {
    if (id in deps) return deps[id]
    throw new Error(`Unexpected dependency: ${id}`)
  }, process: { env: environment }, console, URL, Headers, Request, Response, TextEncoder, Date, Buffer })
  return module.exports
}
const securityDeps = { 'node:crypto': crypto, zod }
const security = load('../lib/mcp/security.ts', securityDeps)

test('OAuth requires a canonical secure origin and rejects credentials or paths', () => {
  for (const origin of ['http://example.com', 'https://user:pass@example.com', 'https://example.com/path', 'https://example.com?x=1']) {
    assert.throws(() => load('../lib/mcp/security.ts', securityDeps, { ...env, MCP_OAUTH_ORIGIN: origin }).oauthURLs())
  }
  assert.equal(load('../lib/mcp/security.ts', securityDeps, { ...env, MCP_OAUTH_ORIGIN: 'http://localhost:3107' }).oauthURLs().origin, 'http://localhost:3107')
  assert.throws(() => load('../lib/mcp/security.ts', securityDeps, { ...env, NODE_ENV: 'production', MCP_OAUTH_ORIGIN: 'http://localhost:3107' }).oauthURLs())
})

test('client callbacks, scopes and PKCE are strictly validated', () => {
  for (const uri of ['javascript:alert(1)', 'http://evil.example', 'https://user:pass@example.com', 'https://example.com/#fragment']) assert.equal(security.validRedirect(uri), false)
  assert.equal(security.validRedirect('http://127.0.0.1:1234/callback'), true)
  assert.equal(security.parseScope('posts:read posts:read posts:write'), 'posts:read posts:write')
  assert.throws(() => security.parseScope('users:write'))
  const verifier = security.randomToken()
  assert.equal(security.validVerifier(verifier, security.hash(verifier)), true)
  assert.equal(security.validVerifier('short', security.hash('short')), false)
  assert.equal(security.validVerifier(verifier, security.hash('different')), false)
})

function harness() {
  const credentials = new Map()
  const connections = new Map()
  const calls = []
  const user = { id: 1, email: 'admin@example.com', collection: 'cms-users' }
  const payload = {
    async auth({ headers }) { return { user: headers.get('cookie')?.includes('session=valid') ? user : null } },
    async create(args) {
      calls.push(args)
      const doc = { ...args.data, id: connections.size + 1 }
      connections.set(doc.id, doc)
      return doc
    },
    async findByID(args) { return args.collection === 'cms-users' ? user : connections.get(args.id) || null },
    async update(args) { Object.assign(connections.get(args.id), args.data); return connections.get(args.id) },
  }
  const store = {
    async saveCredential(_payload, key, kind, data, expires) {
      if (credentials.has(key)) throw Object.assign(new Error('duplicate'), { code: '23505' })
      credentials.set(key, { kind, data, expires, used: false })
    },
    async readCredential(_payload, key, kind) {
      const value = credentials.get(key)
      return value?.kind === kind && !value.used && value.expires > new Date() ? value.data : null
    },
    async consumeCredential(_payload, key, kind) {
      const value = credentials.get(key)
      if (!value || value.kind !== kind || value.used || value.expires <= new Date()) return null
      value.used = true
      return value.data
    },
    async reusedRefresh(_payload, key) { const value = credentials.get(key); return value?.kind === 'refresh' && value.used ? value.data.connectionId : null },
    async pruneCredentials() {}, async allowRegistration() { return true },
  }
  const oauth = load('../lib/mcp/oauth.ts', { jose, '../cms': { getCMS: async () => payload }, './security': security, './store': store })
  const post = (action, body, headers = {}) => oauth.handleOAuth(new Request(`${base}/oauth/${action}`, {
    method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded', ...headers }, body: new URLSearchParams(body),
  }), action)
  const register = async (extra = {}) => {
    const response = await oauth.handleOAuth(new Request(`${base}/oauth/register`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ client_name: '<script>Untrusted</script>', redirect_uris: ['https://client.example/callback'], ...extra }) }), 'register')
    assert.equal(response.status, 201)
    return response.json()
  }
  const approve = async (client, scope = 'posts:read posts:write posts:delete') => {
    const verifier = security.randomToken()
    const args = { client_id: client.client_id, response_type: 'code', redirect_uri: client.redirect_uris[0], code_challenge: security.hash(verifier), code_challenge_method: 'S256', resource: base, state: 'client-state', scope }
    const url = `${base}/oauth/authorize?${new URLSearchParams(args)}`
    const response = await oauth.handleOAuth(new Request(url, { headers: { cookie: 'session=valid' } }), 'authorize')
    assert.equal(response.status, 200)
    assert.equal(response.headers.get('referrer-policy'), 'origin')
    const policy = response.headers.get('content-security-policy')
    assert.equal(policy.split(';').map(part => part.trim()).find(part => part.startsWith('form-action ')), `form-action 'self' ${new URL(args.redirect_uri).origin}`)
    const html = await response.text()
    assert.ok(html.includes('&lt;script&gt;Untrusted&lt;/script&gt;'))
    assert.ok(!html.includes('<script>Untrusted</script>'))
    const ticket = html.match(/name="ticket" value="([^"]+)"/)[1]
    const consentCookie = response.headers.get('set-cookie').split(';')[0]
    assert.match(response.headers.get('set-cookie'), /SameSite=None; Secure/)
    const form = new URLSearchParams({ ticket, decision: 'approve' })
    for (const item of scope.split(' ')) form.append('scope', item)
    const approved = await post('authorize', form, { cookie: `session=valid; ${consentCookie}`, origin: env.MCP_OAUTH_ORIGIN })
    assert.equal(approved.status, 303)
    const callback = new URL(approved.headers.get('location'))
    assert.equal(callback.searchParams.get('state'), 'client-state')
    const exchange = { grant_type: 'authorization_code', code: callback.searchParams.get('code'), code_verifier: verifier, redirect_uri: args.redirect_uri, client_id: client.client_id, resource: base, ...(client.client_secret ? { client_secret: client.client_secret } : {}) }
    return { exchange, form, consentCookie, post }
  }
  return { oauth, payload, register, approve, post, connections, credentials, calls }
}

test('MCP discovery advertises OAuth and endpoints; MCP is disabled unless explicitly enabled', () => {
  const { oauth } = harness()
  assert.equal(oauth.metadata('resource').status, 200)
  const disabled = load('../lib/mcp/oauth.ts', { jose, '../cms': {}, './security': security, './store': {} }, { ...env, MCP_ENABLED: '0' })
  assert.equal(disabled.metadata('resource').status, 503)
})

test('authorization redirects to CMS login and rejects callback substitution before redirecting', async () => {
  const h = harness()
  const client = await h.register()
  const params = new URLSearchParams({ client_id: client.client_id, redirect_uri: client.redirect_uris[0], response_type: 'code', code_challenge: security.hash(security.randomToken()), code_challenge_method: 'S256', resource: base })
  const response = await h.oauth.handleOAuth(new Request(`${base}/oauth/authorize?${params}`), 'authorize')
  assert.equal(response.status, 303)
  assert.equal(new URL(response.headers.get('location')).pathname, '/cms/login')
  params.set('redirect_uri', 'https://evil.example/callback')
  const invalid = await h.oauth.handleOAuth(new Request(`${base}/oauth/authorize?${params}`), 'authorize')
  assert.equal(invalid.status, 400)
  assert.equal(invalid.headers.get('location'), null)
})

test('consent checks Origin, browser nonce and replay protection', async () => {
  const h = harness()
  const approval = await h.approve(await h.register())
  assert.equal((await h.post('authorize', approval.form, { cookie: `session=valid; ${approval.consentCookie}`, origin: 'https://evil.example' })).status, 403)
  assert.equal((await h.post('authorize', approval.form, { cookie: 'session=valid', origin: env.MCP_OAUTH_ORIGIN })).status, 403)
  assert.equal((await h.post('authorize', approval.form, { cookie: `session=valid; ${approval.consentCookie}`, origin: env.MCP_OAUTH_ORIGIN })).status, 400)
  assert.equal(h.connections.size, 1)
})

test('authorization codes require PKCE, exact client and resource and can be redeemed once', async () => {
  const h = harness()
  const { exchange } = await h.approve(await h.register())
  assert.equal((await h.post('token', { ...exchange, resource: 'https://evil.example' })).status, 400)
  assert.equal((await h.post('token', { ...exchange, code_verifier: security.randomToken() })).status, 400)
  const results = await Promise.all([h.post('token', exchange), h.post('token', exchange)])
  assert.deepEqual(results.map(response => response.status).sort(), [200, 400])
  const tokens = await results.find(response => response.status === 200).json()
  assert.equal(tokens.token_type, 'Bearer')
  assert.ok(await h.oauth.authenticateMCP(new Request(base, { headers: { authorization: `Bearer ${tokens.access_token}` } })))
  h.connections.get(1).revoked = true
  assert.equal(await h.oauth.authenticateMCP(new Request(base, { headers: { authorization: `Bearer ${tokens.access_token}` } })), null)
})

test('refresh tokens rotate and reuse revokes the entire connection', async () => {
  const h = harness()
  const client = await h.register()
  const { exchange } = await h.approve(client, 'posts:read')
  const initial = await (await h.post('token', exchange)).json()
  const args = { grant_type: 'refresh_token', refresh_token: initial.refresh_token, client_id: client.client_id, resource: base }
  const next = await (await h.post('token', args)).json()
  assert.ok(next.refresh_token && next.refresh_token !== initial.refresh_token)
  assert.equal(next.scope, 'posts:read')
  assert.equal((await h.post('token', args)).status, 400)
  assert.equal(h.connections.get(1).revoked, true)
  assert.equal((await h.post('token', { ...args, refresh_token: next.refresh_token })).status, 400)
})

test('confidential client secrets and token revocation are enforced', async () => {
  const h = harness()
  const client = await h.register({ token_endpoint_auth_method: 'client_secret_post' })
  const { exchange } = await h.approve(client)
  assert.equal((await h.post('token', { ...exchange, client_secret: 'wrong' })).status, 401)
  const tokens = await (await h.post('token', exchange)).json()
  assert.equal((await h.post('revoke', { client_id: client.client_id, client_secret: client.client_secret, token: tokens.access_token })).status, 200)
  assert.equal(h.connections.get(1).revoked, true)
})

test('connections can only be managed by their owner and their identity/scopes are immutable', () => {
  const { MCPConnections } = load('../collections/MCPConnections.ts', {})
  assert.equal(MCPConnections.access.read({ req: {} }), false)
  assert.equal(MCPConnections.access.create({ req: { user: { id: 1, collection: 'cms-users' } } }), false)
  assert.equal(MCPConnections.access.update({ req: { user: { id: 1, collection: 'cms-users' } } }).user.equals, 1)
  for (const name of ['user', 'scope', 'clientId', 'expiresAt']) assert.equal(MCPConnections.fields.find(field => field.name === name).access.update(), false)
})
