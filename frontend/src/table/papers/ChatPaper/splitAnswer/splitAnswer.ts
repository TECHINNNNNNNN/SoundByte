interface Part {
  text: string
  isBold?: boolean
  link?: string
}

const MARKS = /(\*\*.+?\*\*|\[[^\]]+\]\(https?:\/\/[^\s)]+\))/g
const BOLD = /^\*\*(.+?)\*\*$/
const LINK = /^\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)$/

// Splits an answer into paragraphs, and reads the **bold** and [links](https://...) that the model writes
export function splitAnswer(answer: string): Part[][] {
  return answer
    .split(/\n+/)
    .filter((line) => line.trim())
    .map((line) =>
      line
        // "### Title" and "- point" at the start of a line
        .replace(/^\s*(#{1,6}|[-*])\s+/, '')
        .split(MARKS)
        .filter(Boolean)
        .map((part) => {
          const bold = part.match(BOLD)
          if (bold) return { text: bold[1], isBold: true }
          const link = part.match(LINK)
          return link ? { text: link[1], link: link[2] } : { text: part }
        }),
    )
}
