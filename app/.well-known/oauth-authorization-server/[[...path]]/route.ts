import { metadata, oauthOptions } from '@/lib/mcp/oauth'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'
export async function GET(_request: Request, context: { params: Promise<{ path?: string[] }> }) {
  const path = (await context.params).path?.join('/')
  if (path && path !== 'api/cms/mcp/oauth') return new Response(null, { status: 404 })
  return metadata('authorization')
}
export const OPTIONS = oauthOptions
