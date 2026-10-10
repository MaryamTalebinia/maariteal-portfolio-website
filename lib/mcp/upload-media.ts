import path from 'node:path'
import sharp from 'sharp'
import { z } from 'zod'
import type { PayloadRequest } from 'payload'

const maxBytes = 3 * 1024 * 1024
const imageTypes = {
  jpeg: { extension: 'jpg', mimeType: 'image/jpeg' },
  png: { extension: 'png', mimeType: 'image/png' },
  webp: { extension: 'webp', mimeType: 'image/webp' },
  gif: { extension: 'gif', mimeType: 'image/gif' },
  avif: { extension: 'avif', mimeType: 'image/avif' },
} as const

export const uploadMediaParameters = z.object({
  fileName: z.string().min(1).max(200).describe('Original image filename, for example artwork.png.'),
  alt: z.string().trim().min(1).max(500).describe('Description of the image for accessibility and the media library.'),
  base64: z.string().min(1).describe('Image bytes encoded as standard base64, optionally prefixed with data:image/...;base64,. Maximum decoded size: 3 MiB.'),
}).shape

export async function uploadMedia(args: Record<string, unknown>, req: PayloadRequest) {
  if (req.user?.collection !== 'cms-users') throw new Error('CMS sign-in is required to upload media.')
  const { fileName, alt, base64 } = z.object(uploadMediaParameters).parse(args)
  const encoded = base64.replace(/^data:image\/[a-z0-9.+-]+;base64,/i, '')
  if (encoded.length > Math.ceil(maxBytes / 3) * 4 || !/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(encoded)) {
    throw new Error('The image must be valid base64 and no larger than 3 MiB.')
  }
  const data = Buffer.from(encoded, 'base64')
  if (!data.length || data.length > maxBytes || data.toString('base64') !== encoded) {
    throw new Error('The image must be valid base64 and no larger than 3 MiB.')
  }

  let format: keyof typeof imageTypes
  try {
    const metadata = await sharp(data, { failOn: 'error', limitInputPixels: 40_000_000 }).metadata()
    if (!metadata.format || !(metadata.format in imageTypes)) throw new Error('unsupported')
    format = metadata.format as keyof typeof imageTypes
  } catch {
    throw new Error('Upload a valid JPEG, PNG, WebP, GIF, or AVIF image.')
  }

  const baseName = path.basename(fileName.replaceAll('\\', '/')).replace(/\.[^.]+$/, '')
    .replace(/[^a-zA-Z0-9_-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80) || 'image'
  const type = imageTypes[format]
  const media = await req.payload.create({
    collection: 'cms-media',
    data: { alt },
    file: { data, name: `${baseName}.${type.extension}`, mimetype: type.mimeType, size: data.length },
    req,
    user: req.user,
    overrideAccess: false,
  })
  return { content: [{ type: 'text' as const, text: JSON.stringify({
    id: media.id, url: media.url, filename: media.filename, mimeType: media.mimeType,
    filesize: media.filesize, alt: media.alt,
  }) }] }
}
