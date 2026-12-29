import { useLayoutEffect, useMemo, useRef, useState } from 'react'
import { cutShort } from '../cutShort/cutShort'
import { ink } from '../ink/ink'

// Writes a text and leaves out the end if it takes more than `lines` lines. Without `lines` everything stays.
// `box` is what it's written in, with the letters inside the words inside the box.
export function useLines(text: string, lines?: number, grows?: boolean) {
  const box = useRef<HTMLSpanElement>(null)
  const all = useMemo(() => ink(text, grows), [text, grows])
  const [cut, setCut] = useState<{ all: typeof all; most: number }>()
  const most = cut?.all === all ? cut.most : undefined // Forgets it when the text changes
  const written = useMemo(() => (most === undefined ? all : cutShort(all, most)), [all, most])

  useLayoutEffect(() => {
    if (!lines || !box.current) return
    const lineHeight = parseFloat(getComputedStyle(box.current).lineHeight)
    if (box.current.offsetHeight <= lines * lineHeight * 1.08) return

    const tops = [...box.current.children].flatMap((word) =>
      [...word.children].map((letter) => (word as HTMLElement).offsetTop + (letter as HTMLElement).offsetTop),
    )
    const tooLow = tops.findIndex((top) => top > (lines - 0.5) * lineHeight)
    // The dots at the end of a cut text count as a letter here. If only they are too low, one more word has to go.
    const letters = most === undefined ? tops.length : tops.length - 1
    const next = Math.min(tooLow === -1 ? letters : tooLow, letters - 1)
    if (next > 0) setCut({ all, most: next })
  }, [all, most, written, lines])

  return { box, written }
}
