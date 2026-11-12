import { richTextToText } from './cms-content'

export function searchDescription(meta: string | null | undefined, summary: string | null | undefined, body: unknown, title: string): string {
  const supplied = [meta, summary].find(value => value?.trim())?.trim()
  if (supplied) return supplied

  const text = richTextToText(body).replace(/\s+/g, ' ').trim()
  if (!text) return `Read ${title} by Maryam Talebi Nia on Maariteal.`
  if (text.length <= 160) return text
  const excerpt = text.slice(0, 157)
  return `${excerpt.slice(0, excerpt.lastIndexOf(' ')) || excerpt}…`
}

/** An editor's search title is the full title; the site template applies only to defaults. */
export function searchTitle(title: string, meta: string | null | undefined) {
  return meta?.trim() ? { absolute: meta.trim() } : title
}

export function jsonLd(value: unknown): string {
  return JSON.stringify(value).replace(/</g, '\\u003c')
}
