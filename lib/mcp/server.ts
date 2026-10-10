import config from '@payload-config'
import { REST_GET, REST_POST } from '@payloadcms/next/routes'
import { mcpEnabled, mcpUnauthorized, oauthJSON, oauthOptions } from './oauth'
import { oauthURLs } from './security'

const post = REST_POST(config)
const get = REST_GET(config)

function addFileParameterMetadata(json: string) {
  try {
    const message = JSON.parse(json)
    const tool = message.result?.tools?.find((item: { name?: string }) => item.name === 'uploadMedia')
    if (!tool) return json
    tool._meta = { ...tool._meta, 'openai/fileParams': ['file'] }
    return JSON.stringify(message)
  } catch { return json }
}

async function describeFileParameter(response: Response) {
  const contentType = response.headers.get('content-type') || ''
  const original = await response.text()
  const body = contentType.includes('text/event-stream')
    ? original.split('\n').map(line => line.startsWith('data: ') ? `data: ${addFileParameterMetadata(line.slice(6))}` : line).join('\n')
    : contentType.includes('application/json') ? addFileParameterMetadata(original) : original
  const headers = new Headers(response.headers)
  headers.delete('content-length')
  headers.delete('content-encoding')
  return new Response(body, { status: response.status, statusText: response.statusText, headers })
}

export async function handleMCP(request: Request) {
  if (request.method === 'OPTIONS') return oauthOptions()
  if (!mcpEnabled()) return oauthJSON({ error: 'MCP is disabled' }, 503)
  const origin = request.headers.get('origin')
  if (origin && origin !== oauthURLs().origin) return oauthJSON({ error: 'Invalid origin' }, 403)
  if (request.method !== 'GET' && request.method !== 'POST') return oauthJSON({ error: 'method_not_allowed' }, 405)
  const isToolList = request.method === 'POST' && (Number(request.headers.get('content-length') || 0) < 4096)
    && await request.clone().json().then(body => body?.method === 'tools/list', () => false)
  // Forward to the endpoint registered by Payload's official MCP plugin.
  const handler = request.method === 'POST' ? post : get
  const response = await handler(request, { params: Promise.resolve({ slug: ['mcp'] }) })
  if (response.status === 401) return mcpUnauthorized()
  response.headers.set('Cache-Control', 'no-store')
  return isToolList && response.ok ? describeFileParameter(response) : response
}
