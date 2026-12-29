import type { CSSProperties } from 'react'

export interface Word {
  style: CSSProperties
  letters: { sign: string; style?: CSSProperties }[]
}

// How far the hand is off, at most: how much a letter leans in degrees, and its hop off the line and its size in em
const LEAN = 1.4
const HOP = 0.03
const SIZE = 0.035

const LONG = 200 // In a longer text only whole words are off. You don't see more, and it's a lot less work to draw.

// Firefox can only split text since 2024. In an older one only whole words are off.
const splitter = (granularity: 'word' | 'grapheme') =>
  'Segmenter' in Intl ? new Intl.Segmenter('th', { granularity }) : null

// Thai has no spaces, so it's split into words to break its lines in the right places
const thaiWords = splitter('word')
const signs = splitter('grapheme')

const cut = (segmenter: Intl.Segmenter | null, text: string) =>
  segmenter ? [...segmenter.segment(text)].map(({ segment }) => segment) : [text]

// Writes a text like a hand does: no letter sits exactly on the line. The same text always comes out the same.
// When a text `grows`, what's already there stays exactly as it is.
export function ink(text: string, grows = false): (Word | ' ')[] {
  let seed = (grows ? 0 : text.length * 7) + (text.codePointAt(0) ?? 0)
  let length = grows ? 0 : text.length
  const off = (most: number) => {
    seed = (seed * 9301 + 49297) % 233280
    return (seed / 233280 - 0.5) * 2 * most
  }

  let drift = 0 // The hand slowly wanders off the line and comes back
  const write = (word: string): Word => {
    drift = drift * 0.6 + off(HOP * 1.3)
    const style = { transform: `translateY(${drift.toFixed(3)}em) rotate(${off(LEAN / 2).toFixed(2)}deg)` }
    if (grows) length += word.length
    if (length > LONG) return { style, letters: [{ sign: word }] }

    const letters = cut(signs, word).map((sign) => ({
      sign,
      style: {
        transform: `translateY(${off(HOP).toFixed(3)}em) rotate(${off(LEAN).toFixed(2)}deg) scale(${(1 + off(SIZE)).toFixed(3)})`,
        marginRight: `${off(HOP / 2.5).toFixed(3)}em`,
      },
    }))
    return { style, letters }
  }

  return text.split(/(\s+)/).flatMap((part): (Word | ' ')[] => {
    if (!part.trim()) return part ? [' '] : []
    return (/[ก-๙]/.test(part) ? cut(thaiWords, part) : [part]).map(write)
  })
}
