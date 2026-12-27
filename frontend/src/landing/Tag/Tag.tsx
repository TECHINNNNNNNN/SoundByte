import { useEffect, useRef } from 'react'
import styles from './Tag.module.css'
import tagPhoto from './tag.webp'
import screwPhoto from './screw.webp'

const SWING = [0, -7, 5, -3, 1.6, 0] // degrees

// The paper tag that says "Press play". The button under it already says so to screen readers.
export default function Tag({ on }: { on: boolean }) {
  const tagRef = useRef<HTMLImageElement>(null)
  const was = useRef(on)

  // the knob shakes the box, so the tag swings, but not when the page opens
  useEffect(() => {
    if (was.current === on) return
    was.current = on
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
    tagRef.current?.animate(
      SWING.map((degrees) => ({ transform: `rotate(${degrees}deg)` })),
      { duration: 1500, easing: 'ease-out' },
    )
  }, [on])

  return (
    <>
      <img ref={tagRef} className={styles.tag} src={tagPhoto} alt="" />
      <img className={styles.screw} src={screwPhoto} alt="" />
    </>
  )
}
