interface Part {
  text: string
  link?: string
}

// Splits a line into plain text and [links](address). Only for our own words: these links can go anywhere, also to an
// email address.
export function splitLinks(line: string): Part[] {
  return line
    .split(/(\[.+?\]\(.+?\))/)
    .filter(Boolean)
    .map((part) => {
      const link = part.match(/^\[(.+?)\]\((.+?)\)$/)
      return link ? { text: link[1], link: link[2] } : { text: part }
    })
}
