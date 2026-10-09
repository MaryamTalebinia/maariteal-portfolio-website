/** A simple input format for API/MCP authors; the editor still stores Lexical. */
export function textToRichText(text: string) {
  return { root: {
    type: 'root', version: 1, direction: null, format: '' as const, indent: 0,
    children: text.replace(/\r\n?/g, '\n').split(/\n\s*\n/).map(paragraph => ({
      type: 'paragraph', version: 1, direction: null, format: '' as const, indent: 0,
      children: paragraph.split('\n').flatMap((line, index) => [
        ...(index ? [{ type: 'linebreak', version: 1 }] : []),
        { type: 'text', version: 1, text: line, detail: 0, format: 0, mode: 'normal' as const, style: '' },
      ]),
    })),
  } }
}

/** The page title owns H1; normalize pasted or API-authored body headings. */
export function normalizeBodyHeadings<T>(value: T): T {
  if (Array.isArray(value)) return value.map(normalizeBodyHeadings) as T
  if (!value || typeof value !== 'object') return value
  const node = Object.fromEntries(Object.entries(value).map(([key, child]) => [key, normalizeBodyHeadings(child)]))
  if (node.type === 'heading' && node.tag === 'h1') node.tag = 'h2'
  return node as T
}

/** Plain text for search, metadata and the legacy-compatible project adapter. */
export function richTextToText(value: unknown): string {
  if (typeof value === 'string') return value
  if (!value || typeof value !== 'object') return ''
  const node = value as { root?: unknown; type?: string; text?: string; children?: unknown[] }
  if (node.root) return richTextToText(node.root)
  if (node.type === 'linebreak') return '\n'
  if (typeof node.text === 'string') return node.text
  const separator = node.type === 'root' ? '\n\n' : node.type === 'list' ? '\n' : ''
  return (node.children || []).map(richTextToText).join(separator)
}
