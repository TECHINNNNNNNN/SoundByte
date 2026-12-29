import { useState } from 'react'
import { useLines } from './useLines/useLines'
import styles from './Hand.module.css'

interface Props {
  children: string
  /** Leaves out the end of a text that takes more lines than this. */
  lines?: number
  /** More words can come at the end. Only those come in softly, and the rest stays as it is. */
  grows?: boolean
}

const SOFTLY = 'animate-appear motion-reduce:animate-none'

// Handwriting. When the text changes, the new one comes in softly.
// Screen readers get the plain text, or they would spell it out letter by letter.
export default function Hand({ children: text, lines, grows }: Props) {
  const { box, written } = useLines(text, lines, grows)
  const [first] = useState(text)
  const [isRewritten, setIsRewritten] = useState(false)
  if (!grows && !isRewritten && text !== first) setIsRewritten(true)

  return (
    <>
      <span className="sr-only">{text}</span>
      <span
        key={grows ? 'grows' : text}
        ref={box}
        className={`${lines ? styles.lines : ''} ${isRewritten ? SOFTLY : ''}`}
        aria-hidden="true"
      >
        {written.map((word, i) =>
          word === ' ' ? (
            ' '
          ) : (
            <span key={i} className={`${styles.word} ${grows ? SOFTLY : ''}`} style={word.style}>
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
