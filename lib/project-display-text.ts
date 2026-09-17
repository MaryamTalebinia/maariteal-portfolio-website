/** Display-only punctuation cleanup. Never apply to stored data or URL fields. */
export function projectDisplayText(text: string, kind: "title" | "prose" = "prose"): string {
  // Protect literal links, including dash characters within their paths/queries.
  const urls: string[] = []
  const protectedText = text.replace(/(?:https?:\/\/|www\.)[^\s<>]+/g, (url) => {
    urls.push(url)
    return `\u0000${urls.length - 1}\u0000`
  })
  const result = kind === "title"
    ? protectedText.replace(/[ \t]*[—–][ \t]*/g, ": ")
    : protectedText.split("\n").map((line) => {
        // Numbered project descriptions use a label, then its explanation.
        const labeled = line.replace(/^(\s*\d+[.)]\s+[^—–]+?)[ \t]*[—–][ \t]*/, "$1: ")
        // Pair only within a sentence, never across paragraphs or list items.
        return labeled
          .replace(/[ \t]*[—–][ \t]*([^—–\n.!?]+?)[ \t]*[—–][ \t]*/g, " ($1) ")
          .replace(/[ \t]*[—–][ \t]*/g, ", ")
      }).join("\n")
  return result.replace(/\u0000(\d+)\u0000/g, (_, index) => urls[Number(index)])
}
