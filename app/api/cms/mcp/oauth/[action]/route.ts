import { handleOAuth, oauthOptions } from '@/lib/mcp/oauth'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'
async function handler(request: Request, context: { params: Promise<{ action: string }> }) {
  return handleOAuth(request, (await context.params).action)
}
export const GET = handler
export const POST = handler
export const OPTIONS = oauthOptions
