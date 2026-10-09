import type { CollectionConfig } from 'payload'
import path from 'node:path'
import { authenticated } from './access'

export const Media: CollectionConfig = {
  slug: 'cms-media',
  labels: { singular: 'Image', plural: 'Images' },
  admin: { group: 'Content', useAsTitle: 'alt', defaultColumns: ['filename', 'alt', 'updatedAt'], description: 'Reusable images for project covers and galleries. Describe each image so editors and tools can find it.' },
  access: { read: () => true, create: authenticated, update: authenticated, delete: authenticated },
  upload: {
    mimeTypes: ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif'],
    disableLocalStorage: !(process.env.CMS_LOCAL_UPLOADS === '1' && !process.env.VERCEL),
    staticDir: path.resolve(process.cwd(), '.local-cms/media'),
  },
  fields: [{ name: 'alt', type: 'text', required: true, label: 'Image description' }],
}
