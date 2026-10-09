import type { CollectionConfig, CollectionBeforeValidateHook } from 'payload'
import { contentAccess } from './access'
import { seoFields } from './Projects'
import { reservedProjectSlugs, slugFromTitle } from '../lib/project-url'
import { normalizeBodyHeadings, textToRichText } from '../lib/cms-content'
import { createBreadcrumbsField } from '@payloadcms/plugin-nested-docs'

const reserved = reservedProjectSlugs

const validateHierarchy: CollectionBeforeValidateHook = async ({ data, originalDoc, req }) => {
  if (!data) return data
  const parent = data.parent === undefined ? originalDoc?.parent : data.parent
  const parentID = typeof parent === 'object' && parent ? parent.id : parent
  let slug = data.slug === undefined ? originalDoc?.slug : data.slug
  if (!slug) {
    const base = slugFromTitle(data.title || originalDoc?.title || 'page')
    slug = base
    let suffix = 2
    while (true) {
      const siblings = await req.payload.find({ collection: 'pages', depth: 0, limit: 1, req,
        where: { and: [{ slug: { equals: slug } }, parentID ? { parent: { equals: parentID } } : { parent: { exists: false } },
          ...(originalDoc ? [{ id: { not_equals: originalDoc.id } }] : [])] },
      })
      const projects = !parentID ? await req.payload.find({ collection: 'cms-projects', depth: 0, limit: 1, req, where: { slug: { equals: slug } } }) : null
      if (!siblings.docs.length && (parentID || (!reserved.has(slug) && !projects?.docs.length))) break
      slug = `${base}-${suffix++}`
    }
  }
  data.slug = slug
  const seen = new Set<number | string>(originalDoc ? [originalDoc.id] : [])
  let cursor = parentID
  while (cursor) {
    if (seen.has(cursor)) throw new Error('A page cannot be its own ancestor.')
    seen.add(cursor)
    const ancestor = await req.payload.findByID({ collection: 'pages', id: cursor, depth: 0, req })
    cursor = typeof ancestor.parent === 'object' && ancestor.parent ? ancestor.parent.id : ancestor.parent
  }
  if (!parentID) {
    const projects = await req.payload.find({ collection: 'cms-projects', depth: 0, limit: 1, req,
      where: { slug: { equals: slug } },
    })
    if (projects.docs.length) throw new Error('This URL is already used by a project.')
  }
  if (!parentID && reserved.has(slug)) throw new Error('This URL is reserved by the website.')
  const siblings = await req.payload.find({
    collection: 'pages', depth: 0, limit: 1, req,
    where: { and: [
      { slug: { equals: slug } },
      parentID ? { parent: { equals: parentID } } : { parent: { exists: false } },
      ...(originalDoc ? [{ id: { not_equals: originalDoc.id } }] : []),
    ] },
  })
  if (siblings.docs.length) throw new Error('A page with this URL already exists under this parent.')
  return data
}

export const Pages: CollectionConfig = {
  slug: 'pages',
  admin: { useAsTitle: 'title', group: 'Content', defaultColumns: ['title', 'parent', 'published', 'updatedAt'],
    listSearchableFields: ['title', 'slug', 'excerpt'], description: 'Website pages and subpages. Choose a parent to place a page inside another page.',
    preview: (doc) => doc.published ? (Array.isArray(doc.breadcrumbs) ? doc.breadcrumbs.at(-1)?.url : null) || `/${doc.slug}` : null,
  },
  defaultSort: 'title',
  indexes: [{ fields: ['parent', 'slug'], unique: true }],
  access: contentAccess,
  hooks: { beforeValidate: [validateHierarchy] },
  fields: [
    { name: 'title', type: 'text', required: true, index: true, label: 'Page title', admin: { placeholder: 'Give this page a title', className: 'cms-title-input' } },
    { name: 'slug', type: 'text', required: true, index: true,
      label: 'URL segment', admin: { position: 'sidebar', components: { Field: '/components/cms-slug-field#CMSSlugField' }, description: 'Changing this changes the page and its subpage links.' },
      validate: (value: string | null | undefined) =>
        Boolean(value && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value)) || 'Use lowercase letters, numbers and hyphens.',
    },
    { name: 'parent', type: 'relationship', label: 'Inside another page', relationTo: 'pages', maxDepth: 1, admin: { position: 'sidebar', description: 'Optional. Choose a parent to make this a subpage.' } },
    { name: 'published', type: 'checkbox', label: 'Visible on the website', defaultValue: false, index: true, admin: { position: 'sidebar', description: 'Subpages also need a visible parent.' } },
    createBreadcrumbsField('pages', { admin: { hidden: true } }),
    { type: 'tabs', tabs: [
      { label: 'Content', fields: [
        { name: 'content', type: 'richText', required: true, label: 'Page content',
          typescriptSchema: [({ jsonSchema }) => ({ oneOf: [jsonSchema, { type: 'string', description: 'Plain text; blank lines become paragraphs.' }] })],
          hooks: { beforeValidate: [({ value }) => normalizeBodyHeadings(typeof value === 'string' ? textToRichText(value) : value)] },
        },
        { name: 'excerpt', type: 'textarea', label: 'Short summary', admin: { rows: 2, placeholder: 'A sentence or two to introduce the page', description: 'Optional. Also used as the default search description.' } },
      ] },
      { label: 'SEO', fields: seoFields },
    ] },
  ],
}
