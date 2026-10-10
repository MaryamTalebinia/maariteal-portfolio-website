import type { MCPAccessSettings, MCPPluginConfig } from '@payloadcms/plugin-mcp'
import { UnauthorizedError } from 'payload'
import { authenticateMCP } from './oauth'

// Payload supplies transport, tool schemas and CRUD handlers. This adapter maps
// OAuth grants to the plugin's documented access-control interface.
export const officialMCPOptions: MCPPluginConfig = {
  userCollection: 'cms-users',
  collections: {
    'cms-projects': { enabled: true, description: 'Portfolio posts (Projects). New entries are unpublished by default. Inspect the tool schema for required fields. Confirm deletion with the user; where filters can affect multiple posts.' },
    pages: { enabled: { find: true, create: true, update: true }, description: 'Website pages and subpages. New entries are unpublished by default. Content accepts plain text or Lexical rich text. For a generated URL, supply slug as an empty string. Set project to a project ID for /project-slug/page-slug, or parent to a page ID for a nested subpage; choose one. Nested pages inherit the parent project. Clear the previous relationship when moving between a project and a page. Omit content on updates to preserve formatting. Page deletion is disabled.' },
    'cms-media': { enabled: { find: true }, description: 'Read-only media library. Reuse returned media IDs in project covers and galleries.' },
  },
  mcp: {
    handlerOptions: { basePath: '/api/cms', disableSse: true },
    serverOptions: { serverInfo: { name: 'Payload MCP Server', version: '3.90.2' }, instructions: 'Projects are portfolio posts. Inspect tool schemas before editing. New entries default to unpublished. Obtain explicit user confirmation before deleting posts; deletion filters may affect multiple entries.' },
  },
  overrideAuth: async (req, getDefaultAccess) => {
    const auth = await authenticateMCP(req, req.payload)
    if (auth) {
      const allowed = new Set(auth.scopes)
      return {
        user: auth.user,
        cmsProjects: { find: allowed.has('posts:read'), create: allowed.has('posts:write'), update: allowed.has('posts:write'), delete: allowed.has('posts:delete') },
        pages: { find: allowed.has('pages:read'), create: allowed.has('pages:write'), update: allowed.has('pages:write'), delete: false },
        cmsMedia: { find: allowed.has('posts:read') || allowed.has('pages:read'), create: false, update: false, delete: false },
      }
    }
    // Retain native API-key ownership/permissions, with an explicit allowlist.
    const settings = await getDefaultAccess()
    // The plugin's resolver has already validated the active API key by its
    // index. Payload no longer sets enableAPIKey for newly created keys.
    if (settings.user?.collection !== 'cms-users') throw new UnauthorizedError()
    const flags = (name: string, operations: string[]) => {
      const value = settings[name] as Record<string, unknown> | undefined
      return Object.fromEntries(operations.map(operation => [operation, value?.[operation] === true]))
    }
    return {
      user: settings.user,
      cmsProjects: flags('cmsProjects', ['find', 'create', 'update', 'delete']),
      pages: { ...flags('pages', ['find', 'create', 'update']), delete: false },
      cmsMedia: { ...flags('cmsMedia', ['find']), create: false, update: false, delete: false },
    } satisfies MCPAccessSettings
  },
}
