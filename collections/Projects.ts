import type { CollectionConfig, CollectionBeforeValidateHook, Field } from 'payload'
import { APIError } from 'payload'
import { contentAccess } from './access'
import { reservedProjectSlugs, slugFromTitle } from '../lib/project-url'
import { normalizeBodyHeadings, textToRichText } from '../lib/cms-content'

export const seoFields: Field[] = [
  { name: 'searchPreview', type: 'ui', admin: { components: { Field: '/components/cms-search-preview#CMSSearchPreview' } } },
  { name: 'meta_title', type: 'text', label: 'Search title', admin: { placeholder: 'Uses your title by default' } },
  { name: 'meta_description', type: 'textarea', label: 'Search description', admin: { rows: 3, placeholder: 'Uses your summary by default' } },
  { type: 'collapsible', label: 'Advanced search settings', admin: { initCollapsed: true }, fields: [
    { name: 'meta_keywords', type: 'text', label: 'Keywords', admin: { description: 'Optional. Separate keywords with commas.' } },
    { name: 'seo_language', type: 'text', defaultValue: 'en', label: 'Language code', admin: { description: 'Use en for English.' } },
  ] },
]

const assignSlug: CollectionBeforeValidateHook = async ({ data, originalDoc, req }) => {
  if (!data) return data
  const taken = async (slug: string) => {
    const projects = await req.payload.find({ collection: 'cms-projects', depth: 0, limit: 1, req,
      where: { and: [{ slug: { equals: slug } }, ...(originalDoc ? [{ id: { not_equals: originalDoc.id } }] : [])] },
    })
    const pages = await req.payload.find({ collection: 'pages', depth: 0, limit: 1, req,
      where: { and: [{ slug: { equals: slug } }, { parent: { exists: false } }, { project: { exists: false } }] },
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
  admin: { useAsTitle: 'title', group: 'Content', defaultColumns: ['title', 'published', 'slug', 'updatedAt'],
    listSearchableFields: ['title', 'slug', 'excerpt'], description: 'Portfolio projects. Save as a draft while preparing content; publish when ready.',
    preview: (doc) => doc.published && doc.slug ? `/${doc.slug}` : null,
  },
  defaultSort: 'display_order',
  access: contentAccess,
  fields: [
    { name: 'title', type: 'text', required: true, index: true, label: 'Project name', admin: { placeholder: 'Give this project a name', className: 'cms-title-input' } },
    { name: 'slug', type: 'text', required: true, unique: true,
      label: 'URL segment', admin: { position: 'sidebar', components: { Field: '/components/cms-slug-field#CMSSlugField' }, description: 'Changing this changes the project and its page links.' },
      validate: (value: string | null | undefined) =>
        Boolean(value && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value)) || 'Use lowercase letters, numbers and hyphens.',
    },
    { name: 'published', type: 'checkbox', label: 'Visible on the website', defaultValue: false, index: true, admin: { position: 'sidebar', description: 'Leave off to save as a draft.' } },
    { type: 'collapsible', label: 'Homepage placement', admin: { position: 'sidebar', initCollapsed: true }, fields: [
      { name: 'display_order', type: 'number', defaultValue: 0, required: true, index: true, label: 'Position', admin: { description: 'Lower numbers appear first.' } },
    ] },
    { type: 'tabs', tabs: [
      { label: 'Content', fields: [
        { name: 'content', type: 'richText', required: true, label: 'About the project',
          typescriptSchema: [({ jsonSchema }) => ({ oneOf: [jsonSchema, { type: 'string', description: 'Plain text; blank lines become paragraphs.' }] })],
          hooks: { beforeValidate: [({ value }) => normalizeBodyHeadings(typeof value === 'string' ? textToRichText(value) : value)] },
        },
        { name: 'excerpt', type: 'textarea', label: 'Short summary', admin: { rows: 2, placeholder: 'A sentence or two to introduce the project', description: 'Optional. Also used as the default search description.' } },
      ] },
      { label: 'Media', fields: [
        { name: 'cover', type: 'upload', relationTo: 'cms-media', label: 'Thumbnail', admin: { description: 'Optional. Uses your first gallery image or YouTube thumbnail when left empty.' } },
        { name: 'cover_image', type: 'text', label: 'Thumbnail image URL', admin: { components: { Field: '/components/cms-image-url-field#CMSImageURLField' }, description: 'Used when no uploaded thumbnail is selected.' } },
        { name: 'youtube_url', type: 'text', label: 'Video link', admin: { placeholder: 'Paste a YouTube link', description: 'Optional. Adds a play icon to the thumbnail automatically.' } },
        { name: 'images', type: 'array', label: 'Gallery', admin: { description: 'Add images, then drag them into the order you want.' }, fields: [
          { name: 'image', type: 'upload', relationTo: 'cms-media', label: 'Image' },
          { name: 'image_url', type: 'text', label: 'Image URL', admin: { components: { Field: '/components/cms-image-url-field#CMSImageURLField' } } },
          { type: 'collapsible', label: 'Custom image description', admin: { initCollapsed: true }, fields: [
            { name: 'alt_text', type: 'text', label: 'Description', admin: { description: 'Optional override. Uploaded images already have a description in the media library.' } },
          ] },
        ] },
      ] },
      { label: 'SEO', fields: seoFields },
      { label: 'Pages', fields: [
        { name: 'pages', type: 'join', collection: 'pages', on: 'project', label: 'Project pages', maxDepth: 0,
          defaultSort: 'title', admin: { allowCreate: true, defaultColumns: ['title', 'slug', 'published'],
            description: 'Add supporting pages to this project. Each page can have its own subpages.' } },
      ] },
    ] },
    { name: 'legacyCreatedAt', type: 'date', admin: { hidden: true } },
    { name: 'legacyUpdatedAt', type: 'date', admin: { hidden: true } },
  ],
  hooks: { beforeValidate: [assignSlug], beforeChange: [({ data, operation }) => {
    // Imported timestamps retain reviewed SEO until an editor changes the project.
    if (operation === 'update') data.legacyUpdatedAt = null
    return data
  }], beforeDelete: [async ({ id, req }) => {
    const children = await req.payload.find({ collection: 'pages', depth: 0, limit: 1, req,
      where: { project: { equals: id } } })
    if (children.docs.length) throw new APIError('Move or delete this project’s pages before deleting the project.', 400)
  }] },
}
