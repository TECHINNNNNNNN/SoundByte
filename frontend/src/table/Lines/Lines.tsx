import { useContext, useEffect, useRef, type ReactNode } from 'react'
import Hand from '../Hand/Hand'
import pens from '../Hand/Hand.module.css'
import { TitleId } from '../TitleId/TitleId'
import styles from './Lines.module.css'

// What the papers are written with: a title, paragraphs, facts, what went wrong, and a row of tools.

const byHand = (text: ReactNode) => (typeof text === 'string' ? <Hand>{text}</Hand> : text)

export function Title({ children }: { children: ReactNode }) {
  return (
    <h2 id={useContext(TitleId)} className={`${styles.title} ${pens.pen}`}>
      {byHand(children)}
    </h2>
  )
}

export function About({ children }: { children: ReactNode }) {
  return (
    <p className={`${styles.about} ${pens.pencil}`}>
      {byHand(children)}
    </p>
  )
}

export function Fact({ children }: { children: string }) {
  return (
    <p className={`${styles.fact} ${pens.pencil}`}>
      <Hand>{children}</Hand>
    </p>
  )
}

// What went wrong. It comes into view on a long paper, and screen readers read it out loud right away.
export function Trouble({ children }: { children?: string }) {
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (children) ref.current?.scrollIntoView({ block: 'center', behavior: 'smooth' })
  }, [children])

  return (
    <div ref={ref} role="alert">
      {children && (
        <p className={`${styles.trouble} ${pens.pen} animate-appear motion-reduce:animate-none`}>
          <Hand>{children}</Hand>
        </p>
      )}
    </div>
  )
}

export function Tools({ children }: { children: ReactNode }) {
  return <div className={styles.tools}>{children}</div>
}
