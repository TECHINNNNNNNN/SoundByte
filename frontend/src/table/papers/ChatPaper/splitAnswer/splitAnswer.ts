import { soFar } from './soFar/soFar.ts'

interface Part {
  text: string
  isBold?: boolean
  link?: string
}

const MARKS = /(\*\*.+?\*\*|\[[^\]]+\]\(https?:\/\/[^\s)]+\))/g
const BOLD = /^\*\*(.+?)\*\*$/
const LINK = /^\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)$/
const LINKS_IN_BRACKETS = /\(((?:\[[^\]]+\]\(https?:\/\/[^\s)]+\)[,;]?\s*)+)\)?/g // The brackets could end up alone on a line

// Splits an answer into paragraphs, and reads the **bold** and [links](https://...) that the model writes.
// Of one that's still coming, it leaves out the last bit until that is whole.
export function splitAnswer(answer: string, isComing = false): Part[][] {
  const paragraphs = answer
    .split(/\n+/)
    .filter((line) => line.trim())
    .map((line) =>
      line
        // "### Title" and "- point" at the start of a line
        .replace(/^\s*(#{1,6}|[-*])\s+/, '')
        .replace(LINKS_IN_BRACKETS, '$1')
        .split(MARKS)
        .filter(Boolean)
        .map((part): Part => {
          const bold = part.match(BOLD)
          if (bold) return { text: bold[1], isBold: true }
          const link = part.match(LINK)
          return link ? { text: link[1], link: link[2] } : { text: part }
        }),
    )

  const last = paragraphs.at(-1)
  const end = last?.at(-1)
  if (isComing && last && end && !end.isBold && !end.link) {
    end.text = soFar(end.text)
    if (!end.text) last.pop()
  }
  return paragraphs.filter((parts) => parts.length)
}
