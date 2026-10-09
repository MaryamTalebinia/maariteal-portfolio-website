import config from '@payload-config'
import { REST_GET, REST_POST } from '@payloadcms/next/routes'
import { mcpEnabled, mcpUnauthorized, oauthJSON, oauthOptions } from './oauth'
import { oauthURLs } from './security'

const post = REST_POST(config)
const get = REST_GET(config)

export async function handleMCP(request: Request) {
  if (request.method === 'OPTIONS') return oauthOptions()
  if (!mcpEnabled()) return oauthJSON({ error: 'MCP is disabled' }, 503)
  const origin = request.headers.get('origin')
  if (origin && origin !== oauthURLs().origin) return oauthJSON({ error: 'Invalid origin' }, 403)
  if (request.method !== 'GET' && request.method !== 'POST') return oauthJSON({ error: 'method_not_allowed' }, 405)
  // Forward to the endpoint registered by Payload's official MCP plugin.
  const handler = request.method === 'POST' ? post : get
  const response = await handler(request, { params: Promise.resolve({ slug: ['mcp'] }) })
  if (response.status === 401) return mcpUnauthorized()
  response.headers.set('Cache-Control', 'no-store')
  return response
}
