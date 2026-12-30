// How far the hand is off, at most: how much a letter leans in degrees, and its hop off the line and its size in em
const LEAN = 1.4
const HOP = 0.03
const SIZE = 0.035

// Thai has no spaces, so it's split into words to break its lines in the right places
const thaiWords = new Intl.Segmenter('th', { granularity: 'word' })
const signs = new Intl.Segmenter('th', { granularity: 'grapheme' })
const cut = (segmenter, text) => [...segmenter.segment(text)].map(({ segment }) => segment)

// Splits a text into words and letters, each a little off the line like a hand writes them.
// The same text always comes out the same. The site does this too, in its ink.ts.
export function handwriting(text) {
  let seed = text.length * 7 + (text.codePointAt(0) ?? 0)
  const off = most => {
    seed = (seed * 9301 + 49297) % 233280
    return (seed / 233280 - 0.5) * 2 * most
  }

  let drift = 0 // The hand slowly wanders off the line and comes back
  const write = word => {
    drift = drift * 0.6 + off(HOP * 1.3)
    return {
      hop: drift,
      lean: off(LEAN / 2),
      letters: cut(signs, word).map(sign => ({
        sign,
        hop: off(HOP),
        lean: off(LEAN),
        size: 1 + off(SIZE),
        space: off(HOP / 2.5)
      }))
    }
  }

  return text.split(/(\s+)/).filter(Boolean).flatMap(part => {
    if (!part.trim()) return ' '
    return (/[ก-๙]/.test(part) ? cut(thaiWords, part) : [part]).map(write)
  })
}
