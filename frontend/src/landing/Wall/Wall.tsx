import type { ReactNode } from 'react'
import styles from './Wall.module.css'
import wide from './wall.webp'
import tall from './wall-tall.webp'

export default function Wall({ children }: { children?: ReactNode }) {
  return (
    <section className={styles.wall}>
      {/* the words painted on the photo, for screen readers and Google */}
      <h1 className="sr-only">
        <span lang="th">ไม่ต้องอ่าน ฟังเอา.</span> Don't read. Just listen.
      </h1>
      {/* what it is, for those who can't see the photo */}
      <p className="sr-only">
        Patongko. Pick a topic and get a short podcast about it in your inbox every day, week or month.
      </p>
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
