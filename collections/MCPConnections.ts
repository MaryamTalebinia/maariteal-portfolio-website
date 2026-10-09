import type { CollectionConfig, Access } from 'payload'

const owner: Access = ({ req }) => req.user?.collection === 'cms-users'
  ? { user: { equals: req.user.id } } : false

export const MCPConnections: CollectionConfig = {
  slug: 'mcp-connections',
  labels: { singular: 'MCP connection', plural: 'MCP connections' },
  admin: {
    group: 'MCP', useAsTitle: 'name',
    components: {
      beforeList: ['/components/cms-mcp-info#CMSMCPInfo'],
    },
    defaultColumns: ['name', 'scope', 'expiresAt', 'revoked'],
    description: 'OAuth connections approved by you. Check Revoked and save to immediately disconnect a client.',
  },
  access: { create: () => false, read: owner, update: owner, delete: owner },
  fields: [
    { name: 'name', type: 'text', required: true, access: { update: () => false } },
    { name: 'user', type: 'relationship', relationTo: 'cms-users', required: true, access: { update: () => false } },
    { name: 'clientId', type: 'text', required: true, admin: { hidden: true }, access: { update: () => false } },
    { name: 'scope', type: 'text', required: true, access: { update: () => false } },
    { name: 'expiresAt', type: 'date', required: true, access: { update: () => false } },
    { name: 'revoked', type: 'checkbox', defaultValue: false },
  ],
}
