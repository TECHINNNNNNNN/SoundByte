import { useState } from 'react'
import { useLines } from './useLines/useLines'
import styles from './Hand.module.css'

interface Props {
  children: string
  /** Leaves out the end of a text that takes more lines than this. */
  lines?: number
}

// Handwriting. When the text changes, the new one comes in softly.
// Screen readers get the plain text, or they would spell it out letter by letter.
export default function Hand({ children: text, lines }: Props) {
  const { box, written } = useLines(text, lines)
  const [first] = useState(text)
  const [isRewritten, setIsRewritten] = useState(false)
  if (!isRewritten && text !== first) setIsRewritten(true)

  return (
    <>
      <span className="sr-only">{text}</span>
      <span
        key={text}
        ref={box}
        className={`${lines ? styles.lines : ''} ${isRewritten ? 'animate-appear motion-reduce:animate-none' : ''}`}
        aria-hidden="true"
      >
        {written.map((word, i) =>
          word === ' ' ? (
            ' '
          ) : (
            <span key={i} className={styles.word} style={word.style}>
              {word.letters.map(({ sign, style }, n) => (
                <span key={n} className={styles.letter} style={style}>
                  {sign}
                </span>
              ))}
            </span>
          ),
        )}
      </span>
    </>
  )
}
