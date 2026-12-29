// Thai has no spaces between words, so this can't just look for one
const splitter = new Intl.Segmenter('th', { granularity: 'word' })

// Takes the first word off a text that's still coming, with the spaces and marks behind it.
// Gives nothing until the second word starts, because until then the first could still get longer.
export function firstWord(text) {
  let words = 0
  for (const { index, isWordLike } of splitter.segment(text)) {
    if (isWordLike && ++words === 2) return text.slice(0, index)
  }
  return null
}
