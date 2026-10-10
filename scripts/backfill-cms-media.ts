import { createHash } from 'node:crypto'
import { getPayload } from 'payload'
import { sql } from '@payloadcms/db-postgres'
import config from '../payload.config'

type SourceImage = { url: string; alt: string }

const allowedMimeTypes = new Map([
  ['image/jpeg', '.jpg'], ['image/png', '.png'], ['image/webp', '.webp'],
  ['image/gif', '.gif'], ['image/avif', '.avif'],
])

async function fetchImage(url: string): Promise<Response> {
  for (let attempt = 1; attempt <= 5; attempt++) {
    try {
      const response = await fetch(url, { signal: AbortSignal.timeout(120_000) })
      if (response.ok || response.status < 500) return response
      if (attempt === 5) return response
    } catch (error) {
      if (attempt === 5) throw error
    }
    console.log(`Retrying image fetch (attempt ${attempt + 1}/5).`)
    await new Promise(resolve => setTimeout(resolve, attempt * 2_000))
  }
  throw new Error('Image fetch retries exhausted.')
}

async function main() {
  if (!process.env.CMS_DATABASE_URL || !process.env.BLOB_READ_WRITE_TOKEN) {
    throw new Error('Set CMS_DATABASE_URL and BLOB_READ_WRITE_TOKEN.')
  }
  const write = process.argv.includes('--write')
  const payload = await getPayload({ config })
  try {
    const { docs: projects } = await payload.find({ collection: 'cms-projects', depth: 0, pagination: false })
    const sources = new Map<string, SourceImage>()
    for (const project of projects) {
      for (const row of project.images || []) {
        if (row.image_url) sources.set(row.image_url, {
          url: row.image_url,
          alt: row.alt_text || `${project.title} image`,
        })
      }
      if (project.cover_image && !sources.has(project.cover_image)) {
        sources.set(project.cover_image, { url: project.cover_image, alt: `${project.title} cover` })
      }
    }
    const existing = await payload.find({ collection: 'cms-media', depth: 0, pagination: false })
    console.log(`${projects.length} projects, ${sources.size} distinct legacy images, ${existing.docs.length} existing media documents.`)
    if (!write) return

    const mediaByURL = new Map<string, number>()
    for (const source of sources.values()) {
      const hash = createHash('sha256').update(source.url).digest('hex').slice(0, 20)
      const previous = existing.docs.find(doc => doc.filename?.startsWith(`legacy-${hash}`))
      if (previous) {
        mediaByURL.set(source.url, previous.id)
        console.log(`Reusing media ${previous.id} for ${hash}.`)
        continue
      }
      const response = await fetchImage(source.url)
      if (!response.ok) throw new Error(`Image ${hash} returned HTTP ${response.status}.`)
      const mime = response.headers.get('content-type')?.split(';')[0]?.toLowerCase() || ''
      const extension = allowedMimeTypes.get(mime)
      if (!extension) throw new Error(`Image ${hash} has unsupported MIME type ${mime}.`)
      const data = Buffer.from(await response.arrayBuffer())
      if (!data.length || data.length > 50_000_000) throw new Error(`Image ${hash} has invalid size ${data.length}.`)
      const name = `legacy-${hash}${extension}`
      const media = await payload.create({
        collection: 'cms-media',
        data: { alt: source.alt },
        file: { data, mimetype: mime, name, size: data.length },
      })
      if (!media.url) throw new Error(`Uploaded image ${hash} has no media URL.`)
      mediaByURL.set(source.url, media.id)
      console.log(`Imported media ${media.id} for ${hash} (${data.length} bytes).`)
    }

    for (const project of projects) {
      if (project.cover_image && !project.cover) {
        const mediaID = mediaByURL.get(project.cover_image)
        if (!mediaID) throw new Error(`Missing cover media for project ${project.id}.`)
        await payload.db.drizzle.execute(sql`UPDATE cms_projects SET cover_id = ${mediaID} WHERE id = ${project.id} AND cover_id IS NULL`)
      }
      for (const row of project.images || []) {
        if (!row.image_url || row.image) continue
        const mediaID = mediaByURL.get(row.image_url)
        if (!mediaID) throw new Error(`Missing gallery media for project ${project.id}.`)
        await payload.db.drizzle.execute(sql`UPDATE cms_projects_images SET image_id = ${mediaID} WHERE id = ${row.id} AND _parent_id = ${project.id} AND image_id IS NULL`)
      }
      console.log(`Linked project ${project.id}.`)
    }
  } finally {
    await payload.destroy()
  }
}

main().then(() => process.exit(0)).catch(error => { console.error(error); process.exit(1) })
