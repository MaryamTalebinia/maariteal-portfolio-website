import type { CollectionConfig } from 'payload'
import path from 'node:path'
import { authenticated } from './access'

const blobStoreID = process.env.BLOB_READ_WRITE_TOKEN?.match(/^vercel_blob_rw_([a-z\d]+)_/i)?.[1]?.toLowerCase()

function adminThumbnail({ doc }: { doc: Record<string, unknown> }): string | null {
  const storedURL = typeof doc.url === 'string' ? doc.url : null
  if (!storedURL) return null
  let blobURL = storedURL
  // Media imported before direct Blob URLs were enabled still has a proxied URL
  // in the database. Its filename and prefix identify the same public Blob.
  if (storedURL.startsWith('/') && blobStoreID && typeof doc.filename === 'string' && !doc._objectKey) {
    const prefix = typeof doc.prefix === 'string' ? doc.prefix.replace(/^\/+|\/+$/g, '') : 'payload'
    blobURL = `https://${blobStoreID}.public.blob.vercel-storage.com/${prefix}/${encodeURIComponent(doc.filename)}`
  }
  if (!blobURL.startsWith('https://') || !new URL(blobURL).hostname.endsWith('.public.blob.vercel-storage.com')) {
    return storedURL
  }
  return `/_next/image?url=${encodeURIComponent(blobURL)}&w=256&q=75`
}

export const Media: CollectionConfig = {
  slug: 'cms-media',
  labels: { singular: 'Image', plural: 'Images' },
  admin: { group: 'Content', useAsTitle: 'alt', defaultColumns: ['filename', 'alt', 'updatedAt'], description: 'Reusable images for project covers and galleries. Describe each image so editors and tools can find it.' },
  access: { read: () => true, create: authenticated, update: authenticated, delete: authenticated },
  upload: {
    adminThumbnail,
    cacheTags: false,
    mimeTypes: ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif'],
    disableLocalStorage: !(process.env.CMS_LOCAL_UPLOADS === '1' && !process.env.VERCEL),
    staticDir: path.resolve(process.cwd(), '.local-cms/media'),
  },
  fields: [{ name: 'alt', type: 'text', required: true, label: 'Image description' }],
}
