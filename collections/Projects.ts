import type { CollectionConfig, CollectionBeforeValidateHook, Field } from 'payload'
import { contentAccess } from './access'
import { reservedProjectSlugs, slugFromTitle } from '../lib/project-url'

export const seoFields: Field[] = [
  { name: 'meta_title', type: 'text', label: 'SEO title' },
  { name: 'meta_description', type: 'textarea', label: 'SEO description' },
  { name: 'meta_keywords', type: 'text', label: 'Keywords (comma separated)' },
  { name: 'seo_language', type: 'text', defaultValue: 'en' },
]

const assignSlug: CollectionBeforeValidateHook = async ({ data, originalDoc, req }) => {
  if (!data) return data
  const taken = async (slug: string) => {
    const projects = await req.payload.find({ collection: 'cms-projects', depth: 0, limit: 1, req,
      where: { and: [{ slug: { equals: slug } }, ...(originalDoc ? [{ id: { not_equals: originalDoc.id } }] : [])] },
    })
    const pages = await req.payload.find({ collection: 'pages', depth: 0, limit: 1, req,
      where: { and: [{ slug: { equals: slug } }, { parent: { exists: false } }] },
    })
    return reservedProjectSlugs.has(slug) || Boolean(projects.docs.length || pages.docs.length)
  }
  let slug = data.slug === undefined ? originalDoc?.slug : data.slug
  if (!slug) {
    const base = slugFromTitle(data.title || originalDoc?.title || 'project')
    slug = base
    let suffix = 2
    while (await taken(slug)) slug = `${base}-${suffix++}`
  } else if (await taken(slug)) {
    throw new Error('This URL is reserved or already used by a project or page.')
  }
  // Keep existing slugs stable when the project title changes.
  data.slug = slug
  return data
}

export const Projects: CollectionConfig = {
  slug: 'cms-projects',
  labels: { singular: 'Project', plural: 'Projects' },
  admin: { useAsTitle: 'title', defaultColumns: ['title', 'published', 'display_order'] },
  access: contentAccess,
  fields: [
    { name: 'title', type: 'text', required: true },
    { name: 'slug', type: 'text', required: true, unique: true,
      admin: { description: 'Public URL, e.g. sunset-hues becomes /sunset-hues. Generated from the title when left blank. Changing it changes the public URL.' },
      validate: (value: string | null | undefined) =>
        Boolean(value && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value)) || 'Use lowercase letters, numbers and hyphens.',
    },
    { name: 'excerpt', type: 'textarea' },
    { name: 'content', type: 'textarea', required: true },
    { name: 'cover', type: 'upload', relationTo: 'cms-media', label: 'Cover image', admin: { description: 'Homepage thumbnail. For video projects, use a custom image or leave blank to use a gallery image or the YouTube thumbnail.' } },
    { name: 'cover_image', type: 'text', label: 'Existing cover URL', admin: { description: 'Used when no cover upload is selected.' } },
    { name: 'youtube_url', type: 'text', label: 'YouTube URL', admin: { description: 'Video projects automatically show a centered play icon on their homepage thumbnail.' } },
    { name: 'published', type: 'checkbox', defaultValue: false, index: true },
    { name: 'display_order', type: 'number', defaultValue: 0, required: true },
    { name: 'images', type: 'array', label: 'Gallery (drag to reorder)', fields: [
      { name: 'image', type: 'upload', relationTo: 'cms-media' },
      { name: 'image_url', type: 'text', label: 'Existing image URL' },
      { name: 'alt_text', type: 'text', label: 'Image description' },
    ] },
    ...seoFields,
    { name: 'legacyCreatedAt', type: 'date', admin: { hidden: true } },
    { name: 'legacyUpdatedAt', type: 'date', admin: { hidden: true } },
  ],
  hooks: { beforeValidate: [assignSlug], beforeChange: [({ data, operation }) => {
    // Imported timestamps retain reviewed SEO until an editor changes the project.
    if (operation === 'update') data.legacyUpdatedAt = null
    return data
  }] },
}
