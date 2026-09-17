import type { Post } from "./posts"
import reviewed from "./reviewed-project-seo.json"

/** One reviewed source revision only. Any subsequent admin save takes precedence. */
export function resolveReviewedProject<T extends Post>(post: T): T & { reviewedSeo?: boolean; conceptLabel?: string | null } {
  const entry = reviewed.find(item => item.id === post.id)
  if (!entry || post.title !== entry.source.title ||
      post.meta_title !== entry.source.meta_title ||
      post.meta_description !== entry.source.meta_description ||
      post.cover_image !== entry.source.cover_image ||
      post.updated_at.toISOString() !== entry.source.updated_at) return post
  return { ...post, meta_title: entry.meta_title, meta_description: entry.meta_description,
    reviewedSeo: true, conceptLabel: entry.conceptLabel }
}
