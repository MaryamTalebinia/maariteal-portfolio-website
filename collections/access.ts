import type { Access } from 'payload'

export const authenticated: Access = ({ req }) => Boolean(req.user)
export const publishedOrAuthenticated: Access = ({ req }) =>
  req.user ? true : { published: { equals: true } }

export const contentAccess = {
  read: publishedOrAuthenticated,
  create: authenticated,
  update: authenticated,
  delete: authenticated,
}
