import type { Access } from 'payload'

export const authenticated: Access = ({ req }) => req.user?.collection === 'cms-users'
export const publishedOrAuthenticated: Access = ({ req }) =>
  req.user?.collection === 'cms-users' ? true : { published: { equals: true } }

export const contentAccess = {
  read: publishedOrAuthenticated,
  create: authenticated,
  update: authenticated,
  delete: authenticated,
}
