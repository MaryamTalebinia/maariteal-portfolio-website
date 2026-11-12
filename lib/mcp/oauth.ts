import { SignJWT, jwtVerify, type JWTPayload } from 'jose'
import type { Payload } from 'payload'
import { getCMS } from '../cms'
import { authorizationSchema, clientSchema, escapeHTML, hash, oauthURLs, parseScope, randomToken, scopes, validVerifier } from './security'
import { allowRegistration, consumeCredential, pruneCredentials, readCredential, reusedRefresh, saveCredential } from './store'

type Client = { client_id: string; client_name: string; redirect_uris: string[]; token_endpoint_auth_method: 'none' | 'client_secret_post'; secretHash?: string }
type Authorization = ReturnType<typeof authorizationSchema.parse>
type Grant = { connectionId: number; clientId: string; scope: string; resource: string }
type Code = Grant & { redirectUri: string; challenge: string }
const cookieName = 'mcp_consent'
const lifetime = 60 * 60
const connectionLifetime = 30 * 24 * 60 * 60 * 1000
const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'Authorization, Content-Type, MCP-Protocol-Version', 'Access-Control-Allow-Methods': 'GET, POST, DELETE, OPTIONS', 'Access-Control-Expose-Headers': 'WWW-Authenticate, MCP-Session-Id', 'Cache-Control': 'no-store' }

function secret() {
  if (!process.env.PAYLOAD_SECRET || process.env.PAYLOAD_SECRET.length < 32) throw new Error('PAYLOAD_SECRET must have at least 32 characters.')
  return new TextEncoder().encode(process.env.PAYLOAD_SECRET)
}

export const mcpEnabled = () => process.env.MCP_ENABLED === '1' && process.env.CMS_ENABLED === '1'
export const oauthJSON = (data: unknown, status = 200) => Response.json(data, { status, headers: cors })
const fail = (error: string, status = 400) => oauthJSON({ error }, status)
export const oauthOptions = () => new Response(null, { status: 204, headers: cors })

export function metadata(kind: 'resource' | 'authorization') {
  if (!mcpEnabled()) return fail('MCP is disabled', 503)
  const { origin, issuer, resource } = oauthURLs()
  return oauthJSON(kind === 'resource' ? {
    resource, authorization_servers: [issuer], scopes_supported: scopes, bearer_methods_supported: ['header'],
    resource_name: 'Maariteal CMS posts',
  } : {
    issuer, authorization_endpoint: `${issuer}/authorize`, token_endpoint: `${issuer}/token`,
    registration_endpoint: `${issuer}/register`, revocation_endpoint: `${issuer}/revoke`,
    response_types_supported: ['code'], grant_types_supported: ['authorization_code', 'refresh_token'],
    code_challenge_methods_supported: ['S256'], token_endpoint_auth_methods_supported: ['none', 'client_secret_post'],
    scopes_supported: scopes, service_documentation: `${origin}/cms`,
  })
}

async function currentUser(payload: Payload, request: Request) {
  // OAuth bearer tokens must never be accepted as a browser login.
  const headers = new Headers(request.headers)
  headers.delete('authorization')
  const { user } = await payload.auth({ headers })
  return user?.collection === 'cms-users' ? user : null
}

function cookie(nonce: string, maxAge = 600) {
  // OAuth starts at a separate client origin, so Chrome may treat the consent
  // form POST as cross-site even though the form submits back to this site.
  const sameSite = oauthURLs().origin.startsWith('https:') ? '; SameSite=None; Secure' : '; SameSite=Lax'
  return `${cookieName}=${nonce}; HttpOnly; Path=/api/cms/mcp/oauth/authorize; Max-Age=${maxAge}${sameSite}`
}

async function signed(data: JWTPayload, audience: string, expires: string | number) {
  return new SignJWT(data).setProtectedHeader({ alg: 'HS256', typ: 'JWT' }).setIssuer(oauthURLs().issuer)
    .setAudience(audience).setIssuedAt().setExpirationTime(expires).sign(secret())
}

async function verify(token: string, audience: string) {
  return (await jwtVerify(token, secret(), { issuer: oauthURLs().issuer, audience, algorithms: ['HS256'] })).payload
}

async function authorize(payload: Payload, request: Request) {
  if (request.method === 'GET') {
    let args: Authorization
    try { args = authorizationSchema.parse(Object.fromEntries(new URL(request.url).searchParams)) } catch { return fail('invalid_request') }
    const client = await readCredential<Client>(payload, args.client_id, 'client')
    // Do not redirect any invalid request to an untrusted callback.
    if (!client || !client.redirect_uris.includes(args.redirect_uri)) return fail('invalid_client')
    if (args.resource !== oauthURLs().resource) return fail('invalid_target')
    const user = await currentUser(payload, request)
    if (!user) {
      const login = new URL('/cms/login', oauthURLs().origin)
      login.searchParams.set('redirect', `/api/cms/mcp/oauth/authorize?${new URL(request.url).searchParams}`)
      return Response.redirect(login, 303)
    }
    const nonce = randomToken()
    const ticket = await signed({ args, userId: user.id, nonce }, 'mcp-consent', '10m')
    const descriptions: Record<string, string> = { 'posts:read': 'Read projects, including unpublished drafts and media', 'posts:write': 'Add and modify projects, including publishing changes', 'posts:delete': 'Permanently delete projects', 'blog:read': 'Read blog articles, including unpublished drafts', 'blog:write': 'Add and modify blog articles, including publishing changes', 'blog:delete': 'Permanently delete blog articles', 'pages:read': 'Read pages, subpages, unpublished drafts and media', 'pages:write': 'Add and modify pages and their hierarchy, including publishing changes' }
    const styleNonce = randomToken()
    // Chrome applies form-action to the redirect after the consent POST too.
    // Only permit the callback origin after checking the registered URI above.
    // Escape CSP delimiters even for unusual registered hostnames.
    const callbackOrigin = new URL(args.redirect_uri).origin.replace(/[;'"\s]/g, encodeURIComponent)
    return new Response(`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Connect to the CMS</title><style nonce="${styleNonce}">body{font-family:system-ui;background:#f5f5f5;color:#171717;padding:24px}main{max-width:540px;margin:8vh auto;background:white;padding:32px;border-radius:12px}label{display:block;margin:18px 0}button{padding:12px 20px;margin:12px 12px 0 0;cursor:pointer}small{overflow-wrap:anywhere;color:#555}</style></head><body><main><h1>Connect to the CMS</h1><p><strong>${escapeHTML(client.client_name)}</strong> is requesting access to your CMS content.</p><p>Signed in as ${escapeHTML(user.email || '')}.</p><small>Callback: ${escapeHTML(args.redirect_uri)}</small><form method="post" action="${oauthURLs().issuer}/authorize"><input type="hidden" name="ticket" value="${ticket}">${args.scope.split(' ').map(scope => `<label><input type="checkbox" name="scope" value="${scope}" checked> ${descriptions[scope]}</label>`).join('')}<p>This connection expires in 30 days. You can revoke it at any time in CMS → MCP connections.</p><button name="decision" value="approve">Allow access</button><button name="decision" value="deny">Cancel</button></form></main></body></html>`, {
      // Chrome sends Origin: null for a form POST under no-referrer. Send only
      // the origin so consent keeps its same-origin check without leaking the
      // authorization query parameters in the Referer header.
      headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'Set-Cookie': cookie(nonce), 'Referrer-Policy': 'origin', 'X-Frame-Options': 'DENY', 'Content-Security-Policy': `default-src 'none'; style-src 'nonce-${styleNonce}'; form-action 'self' ${callbackOrigin}; frame-ancestors 'none'; base-uri 'none'` },
    })
  }
  if (request.headers.get('origin') !== oauthURLs().origin) return fail('invalid_request', 403)
  const user = await currentUser(payload, request)
  if (!user) return fail('login_required', 401)
  const form = await request.formData()
  let ticket: JWTPayload
  try { ticket = await verify(String(form.get('ticket') || ''), 'mcp-consent') } catch { return fail('invalid_request') }
  const nonce = request.headers.get('cookie')?.split(';').map(part => part.trim()).find(part => part.startsWith(`${cookieName}=`))?.slice(cookieName.length + 1)
  if (!nonce || ticket.nonce !== nonce || ticket.userId !== user.id) return fail('invalid_request', 403)
  const args = authorizationSchema.parse(ticket.args)
  const client = await readCredential<Client>(payload, args.client_id, 'client')
  if (!client || !client.redirect_uris.includes(args.redirect_uri)) return fail('invalid_client')
  const redirect = new URL(args.redirect_uri)
  if (args.state !== undefined) redirect.searchParams.set('state', args.state)
  if (form.get('decision') !== 'approve') redirect.searchParams.set('error', 'access_denied')
  else {
    let scope: string
    try { scope = parseScope(form.getAll('scope').map(String).join(' ')) } catch { return fail('invalid_scope') }
    if (scope.split(' ').some(item => !args.scope.split(' ').includes(item))) return fail('invalid_scope')
    // Record consent nonces atomically as well, so a submitted form cannot be replayed.
    try { await saveCredential(payload, nonce, 'consent', {}, new Date(Date.now() + 600_000)) } catch (error) {
      if ((error as { code?: string }).code === '23505') return fail('invalid_request')
      throw error
    }
    const connection = await payload.create({ collection: 'mcp-connections', overrideAccess: true,
      data: { name: client.client_name, user: user.id, clientId: client.client_id, scope, revoked: false, expiresAt: new Date(Date.now() + connectionLifetime).toISOString() },
    })
    const code = randomToken()
    await saveCredential(payload, code, 'code', { connectionId: connection.id, clientId: client.client_id, scope, resource: args.resource, redirectUri: args.redirect_uri, challenge: args.code_challenge }, new Date(Date.now() + 300_000))
    redirect.searchParams.set('code', code)
  }
  return new Response(null, { status: 303, headers: { Location: redirect.toString(), 'Set-Cookie': cookie('', 0), 'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer' } })
}

async function activeConnection(payload: Payload, grant: Grant) {
  const connection = await payload.findByID({ collection: 'mcp-connections', id: grant.connectionId, depth: 0, overrideAccess: true, disableErrors: true })
  if (!connection || connection.revoked || Date.parse(connection.expiresAt) <= Date.now() || connection.clientId !== grant.clientId || connection.scope !== grant.scope) return null
  const userId = typeof connection.user === 'number' ? connection.user : connection.user.id
  const user = await payload.findByID({ collection: 'cms-users', id: userId, depth: 0, overrideAccess: true, disableErrors: true })
  if (!user || (user.lockUntil && Date.parse(user.lockUntil) > Date.now())) return null
  return { connection, user: { ...user, collection: 'cms-users' as const } }
}

async function issueTokens(payload: Payload, grant: Grant) {
  const active = await activeConnection(payload, grant)
  if (!active) return fail('invalid_grant')
  const remaining = Math.floor((Date.parse(active.connection.expiresAt) - Date.now()) / 1000)
  if (remaining <= 0) return fail('invalid_grant')
  const expires = Math.min(lifetime, remaining)
  const access = await signed({ sub: String(active.user.id), connectionId: grant.connectionId, clientId: grant.clientId, scope: grant.scope }, grant.resource, `${expires}s`)
  const refresh = randomToken()
  await saveCredential(payload, refresh, 'refresh', grant, new Date(active.connection.expiresAt))
  return oauthJSON({ access_token: access, token_type: 'Bearer', expires_in: expires, refresh_token: refresh, scope: grant.scope })
}

async function token(payload: Payload, request: Request, revoke = false) {
  const form = await request.formData()
  const clientId = String(form.get('client_id') || '')
  const client = await readCredential<Client>(payload, clientId, 'client')
  if (!client || (client.token_endpoint_auth_method === 'client_secret_post' && hash(String(form.get('client_secret') || '')) !== client.secretHash)) return fail('invalid_client', 401)
  if (revoke) {
    const value = String(form.get('token') || '')
    let grant = await readCredential<Grant>(payload, value, 'refresh')
    if (!grant) {
      try {
        const claims = await verify(value, oauthURLs().resource)
        grant = { connectionId: Number(claims.connectionId), clientId: String(claims.clientId), scope: String(claims.scope), resource: oauthURLs().resource }
      } catch { /* RFC 7009: unknown tokens succeed without disclosing validity. */ }
    }
    if (grant?.clientId === clientId) await payload.update({ collection: 'mcp-connections', id: grant.connectionId, overrideAccess: true, data: { revoked: true } })
    return oauthJSON({})
  }
  if (form.get('resource') !== oauthURLs().resource) return fail('invalid_target')
  if (form.get('grant_type') === 'authorization_code') {
    const value = String(form.get('code') || '')
    const code = await readCredential<Code>(payload, value, 'code')
    if (!code || code.clientId !== clientId || code.redirectUri !== form.get('redirect_uri') || !validVerifier(String(form.get('code_verifier') || ''), code.challenge)) return fail('invalid_grant')
    const consumed = await consumeCredential<Code>(payload, value, 'code')
    return consumed ? issueTokens(payload, consumed) : fail('invalid_grant')
  }
  if (form.get('grant_type') === 'refresh_token') {
    const value = String(form.get('refresh_token') || '')
    const grant = await readCredential<Grant>(payload, value, 'refresh')
    if (grant && grant.clientId !== clientId) return fail('invalid_grant')
    if (form.has('scope') && form.get('scope') !== grant?.scope) return fail('invalid_scope')
    const consumed = grant && await consumeCredential<Grant>(payload, value, 'refresh')
    if (!consumed) {
      const reused = await reusedRefresh(payload, value)
      if (reused) {
        const connection = await payload.findByID({ collection: 'mcp-connections', id: reused, depth: 0, disableErrors: true })
        if (connection?.clientId === clientId) await payload.update({ collection: 'mcp-connections', id: reused, data: { revoked: true }, overrideAccess: true })
      }
      return fail('invalid_grant')
    }
    return issueTokens(payload, consumed)
  }
  return fail('unsupported_grant_type')
}

export async function handleOAuth(request: Request, action: string) {
  if (!mcpEnabled()) return fail('MCP is disabled', 503)
  const allowed = action === 'authorize' ? ['GET', 'POST'] : ['POST']
  if (!['authorize', 'register', 'token', 'revoke'].includes(action)) return fail('not_found', 404)
  if (!allowed.includes(request.method)) return fail('method_not_allowed', 405)
  if (Number(request.headers.get('content-length') || 0) > 16_384) return fail('invalid_request', 413)
  if (request.method === 'POST') {
    const contentType = request.headers.get('content-type')?.split(';')[0].trim().toLowerCase()
    if (contentType !== (action === 'register' ? 'application/json' : 'application/x-www-form-urlencoded')) return fail('invalid_request')
  }
  try {
    const payload = await getCMS()
    if (action === 'authorize') return await authorize(payload, request)
    if (action === 'register') {
      let input
      try { input = clientSchema.parse(await request.json()) } catch { return fail('invalid_client_metadata') }
      if (!await allowRegistration(payload)) return fail('registration_rate_limit', 429)
      const clientId = randomToken()
      const clientSecret = input.token_endpoint_auth_method === 'client_secret_post' ? randomToken() : undefined
      await pruneCredentials(payload)
      await saveCredential(payload, clientId, 'client', { ...input, client_id: clientId, secretHash: clientSecret ? hash(clientSecret) : undefined }, new Date(Date.now() + 365 * 24 * 60 * 60 * 1000))
      return oauthJSON({ ...input, client_id: clientId, client_id_issued_at: Math.floor(Date.now() / 1000), ...(clientSecret ? { client_secret: clientSecret, client_secret_expires_at: 0 } : {}) }, 201)
    }
    return await token(payload, request, action === 'revoke')
  } catch (error) {
    console.error('MCP OAuth request failed', error instanceof Error ? error.name : 'Unknown error')
    return fail('server_error', 500)
  }
}

export async function authenticateMCP(request: Pick<Request, 'headers'>, existingPayload?: Payload) {
  const bearer = request.headers.get('authorization')?.match(/^Bearer ([^\s]+)$/i)?.[1]
  if (!bearer) return null
  try {
    const claims = await verify(bearer, oauthURLs().resource)
    if (typeof claims.connectionId !== 'number' || typeof claims.clientId !== 'string' || typeof claims.scope !== 'string') return null
    const payload = existingPayload ?? await getCMS()
    const active = await activeConnection(payload, { connectionId: claims.connectionId, clientId: claims.clientId, scope: claims.scope, resource: oauthURLs().resource })
    if (!active || claims.sub !== String(active.user.id)) return null
    return { payload, user: active.user, scopes: claims.scope.split(' ') }
  } catch { return null }
}

export function mcpUnauthorized() {
  return new Response(JSON.stringify({ error: 'unauthorized' }), { status: 401, headers: {
    ...cors, 'Content-Type': 'application/json',
    'WWW-Authenticate': `Bearer resource_metadata="${oauthURLs().origin}/.well-known/oauth-protected-resource/api/cms/mcp", scope="${scopes.join(' ')}"`,
  } })
}
