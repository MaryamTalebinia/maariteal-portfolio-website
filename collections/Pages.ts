import type { CollectionConfig, CollectionBeforeValidateHook } from 'payload'
import { contentAccess } from './access'
import { seoFields } from './Projects'

const reserved = new Set(['admin', 'cms', 'api', 'posts', 'privacy-policy', 'www', 'opengraph-image'])

const validateHierarchy: CollectionBeforeValidateHook = async ({ data, originalDoc, req }) => {
  if (!data) return data
  const parent = data.parent === undefined ? originalDoc?.parent : data.parent
  const parentID = typeof parent === 'object' && parent ? parent.id : parent
  const slug = data.slug ?? originalDoc?.slug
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
  admin: { useAsTitle: 'title', defaultColumns: ['title', 'slug', 'parent', 'published'] },
  access: contentAccess,
  hooks: { beforeValidate: [validateHierarchy] },
  fields: [
    { name: 'title', type: 'text', required: true },
    { name: 'slug', type: 'text', required: true, index: true,
      admin: { description: 'One URL segment, e.g. illustration. Choose a parent for a subpage.' },
      validate: (value: string | null | undefined) =>
        Boolean(value && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value)) || 'Use lowercase letters, numbers and hyphens.',
    },
    { name: 'excerpt', type: 'textarea' },
    { name: 'content', type: 'richText', required: true },
    { name: 'published', type: 'checkbox', defaultValue: false, index: true },
    ...seoFields,
  ],
}
