import type { Word } from '../ink/ink'

const DOTS = { sign: '…' }

// Keeps the words that fit in `most` letters and ends with dots. A single word that is too long gets cut itself.
export function cutShort(written: (Word | ' ')[], most: number): (Word | ' ')[] {
  const kept: (Word | ' ')[] = []
  let room = most

  for (const part of written) {
    if (part !== ' ') {
      if (part.letters.length > room) break
      room -= part.letters.length
    }
    kept.push(part)
  }
  while (kept.at(-1) === ' ') kept.pop()

  const last = kept.pop() as Word | undefined
  if (last) return [...kept, { ...last, letters: [...last.letters, DOTS] }]

  const first = written.find((part) => part !== ' ')
  return first ? [{ ...first, letters: [...first.letters.slice(0, Math.max(1, most)), DOTS] }] : []
}
