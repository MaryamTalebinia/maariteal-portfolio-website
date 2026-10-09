import type { CollectionConfig } from 'payload'
import { authenticated } from './access'

export const Users: CollectionConfig = {
  slug: 'cms-users',
  auth: true,
  admin: { useAsTitle: 'email' },
  access: { read: authenticated, create: authenticated, update: authenticated, delete: authenticated },
  fields: [{ name: 'name', type: 'text' }],
}
