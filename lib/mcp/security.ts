import { createHash, randomBytes } from 'node:crypto'
import { z } from 'zod'

export const scopes = ['posts:read', 'posts:write', 'posts:delete', 'blog:read', 'blog:write', 'blog:delete', 'pages:read', 'pages:write'] as const
export const randomToken = () => randomBytes(32).toString('base64url')
export const hash = (value: string) => createHash('sha256').update(value).digest('base64url')

export function oauthURLs() {
  const origin = new URL(process.env.MCP_OAUTH_ORIGIN || process.env.NEXT_PUBLIC_SITE_URL || '')
  if (origin.pathname !== '/' || origin.search || origin.hash || origin.username || origin.password ||
    (origin.protocol !== 'https:' && !(process.env.NODE_ENV !== 'production' && origin.protocol === 'http:' && ['localhost', '127.0.0.1', '[::1]'].includes(origin.hostname)))) {
    throw new Error('MCP_OAUTH_ORIGIN must be an HTTPS origin (HTTP loopback is allowed in development).')
  }
  return { origin: origin.origin, issuer: `${origin.origin}/api/cms/mcp/oauth`, resource: `${origin.origin}/api/cms/mcp` }
}

export function parseScope(value: string) {
  const requested = [...new Set(value.split(/\s+/).filter(Boolean))]
  if (!requested.length || requested.some(scope => !scopes.includes(scope as typeof scopes[number]))) {
    throw new Error('invalid_scope')
  }
  return requested.join(' ')
}

export function validRedirect(value: string) {
  try {
    const url = new URL(value)
    return !url.username && !url.password && !url.hash &&
      (url.protocol === 'https:' || (url.protocol === 'http:' && ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname)))
  } catch { return false }
}

export const clientSchema = z.object({
  client_name: z.string().trim().min(1).max(100).default('MCP client'),
  redirect_uris: z.array(z.string().max(2048).refine(validRedirect)).min(1).max(10),
  token_endpoint_auth_method: z.enum(['none', 'client_secret_post']).default('none'),
  grant_types: z.array(z.enum(['authorization_code', 'refresh_token'])).default(['authorization_code', 'refresh_token']),
  response_types: z.array(z.literal('code')).default(['code']),
})

export const authorizationSchema = z.object({
  client_id: z.string().min(1).max(200),
  redirect_uri: z.string().max(2048),
  response_type: z.literal('code'),
  code_challenge: z.string().regex(/^[A-Za-z0-9_-]{43}$/),
  code_challenge_method: z.literal('S256'),
  resource: z.string().url(),
  scope: z.string().default(scopes.join(' ')).transform(parseScope),
  state: z.string().max(2048).optional(),
})

export function validVerifier(verifier: string, challenge: string) {
  return /^[A-Za-z0-9._~-]{43,128}$/.test(verifier) && hash(verifier) === challenge
}

export function escapeHTML(value: string) {
  return value.replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]!)
}
