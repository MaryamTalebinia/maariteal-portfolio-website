import type { CollectionBeforeValidateHook, CollectionConfig } from 'payload'
import { contentAccess } from './access'
import { seoFields } from './Projects'
import { normalizeBodyHeadings, textToRichText } from '../lib/cms-content'
import { slugFromTitle } from '../lib/project-url'

const assignSlug: CollectionBeforeValidateHook = async ({ data, originalDoc, req }) => {
  if (!data) return data
  let slug = data.slug === undefined ? originalDoc?.slug : data.slug
  if (!slug) {
    const base = slugFromTitle(data.title || originalDoc?.title || 'post')
    slug = base
    let suffix = 2
    while (true) {
      const { docs } = await req.payload.find({ collection: 'blog-posts', depth: 0, limit: 1, req,
        where: { and: [{ slug: { equals: slug } }, ...(originalDoc ? [{ id: { not_equals: originalDoc.id } }] : [])] },
      })
      if (!docs.length) break
      slug = `${base}-${suffix++}`
    }
  }
  data.slug = slug
  return data
}

export const BlogPosts: CollectionConfig = {
  slug: 'blog-posts',
  labels: { singular: 'Blog post', plural: 'Blog posts' },
  admin: {
    useAsTitle: 'title', group: 'Content', defaultColumns: ['title', 'published', 'slug', 'updatedAt'],
    listSearchableFields: ['title', 'slug', 'excerpt'],
    description: 'Text-first articles. Images are optional and are not required to publish.',
    preview: doc => doc.published && doc.slug ? `/blog/${doc.slug}` : null,
  },
  defaultSort: '-createdAt',
  access: contentAccess,
  hooks: { beforeValidate: [assignSlug] },
  fields: [
    { name: 'title', type: 'text', required: true, index: true, label: 'Title' },
    { name: 'slug', type: 'text', required: true, unique: true, label: 'URL segment',
      admin: { position: 'sidebar', components: { Field: '/components/cms-slug-field#CMSBlogSlugField' } },
      validate: (value: string | null | undefined) => Boolean(value && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value)) || 'Use lowercase letters, numbers and hyphens.',
    },
    { name: 'published', type: 'checkbox', label: 'Visible on the website', defaultValue: false, index: true,
      admin: { position: 'sidebar', description: 'Leave off to save as a draft.' } },
    { type: 'tabs', tabs: [
      { label: 'Article', fields: [
        { name: 'excerpt', type: 'textarea', label: 'Summary', admin: { rows: 3, description: 'Used on the blog index and as the default search description.' } },
        { name: 'content', type: 'richText', required: true, label: 'Body',
          typescriptSchema: [({ jsonSchema }) => ({ oneOf: [jsonSchema, { type: 'string', description: 'Plain text; blank lines become paragraphs.' }] })],
          hooks: { beforeValidate: [({ value }) => normalizeBodyHeadings(typeof value === 'string' ? textToRichText(value) : value)] },
        },
      ] },
      { label: 'SEO', fields: seoFields },
    ] },
  ],
}
