import type { ReactNode } from 'react'
import styles from './Wall.module.css'
import wide from './wall.webp'
import tall from './wall-tall.webp'

export default function Wall({ children }: { children?: ReactNode }) {
  return (
    <section className={styles.wall}>
      <div className={styles.photo}>
        <picture>
          <source media="(max-aspect-ratio: 5/6)" srcSet={tall} />
          <img
            src={wide}
            alt="A bored orange cat in old headphones sips Thai tea from a bag, next to a blue radio on a pink stool."
          />
        </picture>
        {children}
      </div>
    </section>
  )
}
