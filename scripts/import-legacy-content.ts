import { neon } from '@neondatabase/serverless'
import { getPayload } from 'payload'
import { sql as pgSQL } from '@payloadcms/db-postgres'
import config from '../payload.config'

// Legacy timestamps have no time zone. Treat their stored clock time as UTC,
// regardless of the machine's local time zone used by the Neon Date parser.
function legacyTimestamp(value: Date): string {
  return new Date(Date.UTC(
    value.getFullYear(), value.getMonth(), value.getDate(),
    value.getHours(), value.getMinutes(), value.getSeconds(), value.getMilliseconds(),
  )).toISOString()
}

// Read-only source connection; the old CMS tables and Blob URLs stay intact.
async function main() {
  const sourceURL = process.env.DATABASE_URL || process.env.POSTGRES_URL
  if (!sourceURL || !process.env.CMS_DATABASE_URL) throw new Error('Set DATABASE_URL and CMS_DATABASE_URL.')
  if (sourceURL === process.env.CMS_DATABASE_URL) throw new Error('Use a separate CMS database to isolate the migration.')
  const source = neon(sourceURL)
  const [posts, images] = await Promise.all([
    source`SELECT * FROM posts ORDER BY id`,
    source`SELECT * FROM post_images ORDER BY display_order, id`,
  ])
  if (!process.argv.includes('--write')) {
    console.log(`Ready to import ${posts.length} projects and ${images.length} gallery images. Re-run with --write to import.`)
    return
  }
  const payload = await getPayload({ config })
  try {
    for (const post of posts) {
      const existing = await payload.find({ collection: 'cms-projects', where: { id: { equals: post.id } }, limit: 1 })
      if (existing.docs.length) {
        console.log(`Skipped existing project ${post.id}.`)
        continue
      }
      await payload.create({
        collection: 'cms-projects',
        data: {
          id: post.id, slug: '', title: post.title, excerpt: post.excerpt, content: post.content,
          cover_image: post.cover_image, youtube_url: post.youtube_url,
          published: Boolean(post.published), display_order: post.display_order ?? 0,
          meta_title: post.meta_title, meta_description: post.meta_description,
          meta_keywords: post.meta_keywords, seo_language: post.seo_language || 'en',
          legacyCreatedAt: legacyTimestamp(post.created_at),
          legacyUpdatedAt: legacyTimestamp(post.updated_at),
          images: images.filter(image => image.post_id === post.id).map(image => ({ image_url: image.image_url, alt_text: image.alt_text })),
        },
      })
      console.log(`Imported project ${post.id}.`)
    }
  } finally {
    // Explicit IDs do not advance PostgreSQL's sequence. Keep new projects collision-free,
    // including when an import stops part way through and is resumed later.
    await payload.db.drizzle.execute(pgSQL`
      SELECT setval(pg_get_serial_sequence('cms_projects', 'id'),
        COALESCE((SELECT MAX(id) FROM cms_projects), 1),
        EXISTS(SELECT 1 FROM cms_projects))
    `)
    await payload.destroy()
  }
}

main().then(() => process.exit(0)).catch(error => { console.error(error); process.exit(1) })
