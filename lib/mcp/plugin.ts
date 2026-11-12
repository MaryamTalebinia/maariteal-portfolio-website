import type { MCPAccessSettings, MCPPluginConfig } from '@payloadcms/plugin-mcp'
import { UnauthorizedError } from 'payload'
import { authenticateMCP } from './oauth'
import { uploadMedia, uploadMediaParameters } from './upload-media'

// Payload supplies transport, tool schemas and CRUD handlers. This adapter maps
// OAuth grants to the plugin's documented access-control interface.
export const officialMCPOptions: MCPPluginConfig = {
  userCollection: 'cms-users',
  collections: {
    'cms-projects': { enabled: true, description: 'Portfolio posts (Projects). New entries are unpublished by default. Inspect the tool schema for required fields. Confirm deletion with the user; where filters can affect multiple posts.' },
    'blog-posts': { enabled: true, description: 'Text-first blog articles at /blog/{slug}. Title and content are required; content accepts plain text or Lexical rich text. Images are optional. Leave slug empty to generate it. New entries are unpublished by default. Confirm deletion with the user; where filters can affect multiple articles.' },
    pages: { enabled: { find: true, create: true, update: true }, description: 'Website pages and subpages. New entries are unpublished by default. Content accepts plain text or Lexical rich text. For a generated URL, supply slug as an empty string. Set project to a project ID for /project-slug/page-slug, or parent to a page ID for a nested subpage; choose one. Nested pages inherit the parent project. Clear the previous relationship when moving between a project and a page. Omit content on updates to preserve formatting. Page deletion is disabled.' },
    'cms-media': { enabled: { find: true }, description: 'Read-only media library. Reuse returned media IDs in project covers and galleries.' },
  },
  mcp: {
    handlerOptions: { basePath: '/api/cms', disableSse: true },
    serverOptions: { serverInfo: { name: 'Payload MCP Server', version: '3.90.2' }, instructions: 'Projects are portfolio entries; blog-posts are text-first articles at /blog. Inspect tool schemas before editing. New entries default to unpublished. Use uploadMedia to add images to projects or pages. Obtain explicit user confirmation before deleting entries; deletion filters may affect multiple entries.' },
    tools: [{ name: 'uploadMedia', description: 'Upload a JPEG, PNG, WebP, GIF, or AVIF image to the CMS media library. Pass either a ChatGPT file attachment (up to 10 MiB) or base64 image bytes (up to 3 MiB), plus an accessibility description. Returns a media ID and URL for project covers and galleries. Does not attach the image to a project automatically.', parameters: uploadMediaParameters, handler: uploadMedia }],
  },
  // The plugin adds a stored checkbox for every custom tool. This tool uses the
  // existing project/page write grants instead, so it needs no new DB column.
  overrideApiKeyCollection: collection => ({
    ...collection,
    fields: collection.fields.filter(field => field.type !== 'collapsible' || field.label !== 'Tools'),
  }),
  overrideAuth: async (req, getDefaultAccess) => {
    const auth = await authenticateMCP(req, req.payload)
    if (auth) {
      const allowed = new Set(auth.scopes)
      return {
        user: auth.user,
        cmsProjects: { find: allowed.has('posts:read'), create: allowed.has('posts:write'), update: allowed.has('posts:write'), delete: allowed.has('posts:delete') },
        blogPosts: { find: allowed.has('blog:read'), create: allowed.has('blog:write'), update: allowed.has('blog:write'), delete: allowed.has('blog:delete') },
        pages: { find: allowed.has('pages:read'), create: allowed.has('pages:write'), update: allowed.has('pages:write'), delete: false },
        cmsMedia: { find: allowed.has('posts:read') || allowed.has('pages:read'), create: false, update: false, delete: false },
        'payload-mcp-tool': { uploadMedia: allowed.has('posts:write') || allowed.has('pages:write') },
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
    const projectFlags = flags('cmsProjects', ['find', 'create', 'update', 'delete'])
    const blogFlags = flags('blogPosts', ['find', 'create', 'update', 'delete'])
    const pageFlags = flags('pages', ['find', 'create', 'update'])
    return {
      user: settings.user,
      cmsProjects: projectFlags,
      blogPosts: blogFlags,
      pages: { ...pageFlags, delete: false },
      cmsMedia: { ...flags('cmsMedia', ['find']), create: false, update: false, delete: false },
      'payload-mcp-tool': { uploadMedia: projectFlags.create || pageFlags.create },
    } satisfies MCPAccessSettings
  },
}
