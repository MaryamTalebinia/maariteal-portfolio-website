import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { buildConfig } from 'payload'
import { postgresAdapter } from '@payloadcms/db-postgres'
import { lexicalEditor, HeadingFeature, FixedToolbarFeature } from '@payloadcms/richtext-lexical'
import { nestedDocsPlugin } from '@payloadcms/plugin-nested-docs'
import { mcpPlugin } from '@payloadcms/plugin-mcp'
import { vercelBlobStorage } from '@payloadcms/storage-vercel-blob'
import { Users } from './collections/Users'
import { Media } from './collections/Media'
import { Projects } from './collections/Projects'
import { Pages } from './collections/Pages'
import { BlogPosts } from './collections/BlogPosts'
import { MCPConnections } from './collections/MCPConnections'
import { officialMCPOptions } from './lib/mcp/plugin'

const dirname = path.dirname(fileURLToPath(import.meta.url))

export default buildConfig({
  secret: process.env.PAYLOAD_SECRET || '',
  routes: { admin: '/cms', api: '/api/cms' },
  admin: {
    user: Users.slug,
    components: {
      beforeNavLinks: ['/components/cms-dashboard-link#CMSDashboardLink'],
      beforeDashboard: ['/components/cms-content-guide#CMSContentGuide'],
      afterDashboard: ['/components/cms-mcp-info#CMSMCPInfo'],
    },
    importMap: { baseDir: dirname, importMapFile: path.resolve(dirname, 'app/(payload)/cms/importMap.js') },
  },
  collections: [Users, Media, Projects, BlogPosts, Pages, MCPConnections],
  editor: lexicalEditor({ features: ({ defaultFeatures }) => [
    ...defaultFeatures.filter(feature => feature.key !== 'heading'),
    HeadingFeature({ enabledHeadingSizes: ['h2', 'h3', 'h4'] }),
    FixedToolbarFeature(),
  ] }),
  db: postgresAdapter({
    pool: { connectionString: process.env.CMS_DATABASE_URL || '', max: 3 },
    push: false,
    allowIDOnCreate: true,
    migrationDir: path.resolve(dirname, 'migrations'),
  }),
  plugins: [
    mcpPlugin({ ...officialMCPOptions, disabled: process.env.MCP_ENABLED !== '1' || process.env.CMS_ENABLED !== '1' }),
    nestedDocsPlugin({
      collections: ['pages'],
      generateLabel: (_, doc) => String(doc.title),
      generateURL: docs => docs.map(doc => `/${doc.slug}`).join(''),
    }),
    vercelBlobStorage({
      enabled: Boolean(process.env.BLOB_READ_WRITE_TOKEN),
      collections: { 'cms-media': { prefix: 'payload', disablePayloadAccessControl: true } },
      token: process.env.BLOB_READ_WRITE_TOKEN || '',
      clientUploads: true,
      addRandomSuffix: true,
      alwaysInsertFields: true,
    }),
  ],
  typescript: { outputFile: path.resolve(dirname, 'payload-types.ts') },
})
