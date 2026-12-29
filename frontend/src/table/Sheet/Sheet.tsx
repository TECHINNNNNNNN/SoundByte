import type { ReactNode } from 'react'
import type { Place } from '../places/places'
import { lay } from '../lay/lay'
import { useScene } from '../SceneContext/SceneContext'
import pens from '../Hand/Hand.module.css'
import styles from './Sheet.module.css'

// What's written on a paper that lies on the table. It's written twice as big and then laid down smaller,
// which keeps the letters sharp.
export default function Sheet({ place: { w, h, at, size }, children }: { place: Place; children: ReactNode }) {
  const { scale } = useScene()
  const [width, height] = [w * scale * 2, h * scale * 2]
  const transform = lay(width, height, at.map((n) => n * scale) as Place['at'])
  const fontSize = size * scale * 2

  return (
    <div
      data-sheet // whereItLies looks for it
      className={`${styles.sheet} ${pens.onTable} animate-appear motion-reduce:animate-none`}
      style={{ width, height, transform, fontSize }}
    >
      {children}
    </div>
  )
}
