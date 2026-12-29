import { useRef, type SyntheticEvent } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { useCurtain } from '../../landing/useCurtain/useCurtain'
import { isBare } from '../../table/pickedUp/pickedUp'
import Desk from '../Desk/Desk'
import { PAGES } from '../pages/pages'
import { usePageTurn } from '../usePageTurn/usePageTurn'
import styles from './Book.module.css'

// The shop's account book and the old cat who keeps it. It stays open while you go from one of its pages to another.
// What people type goes on top of the boxes painted in the photo. Everything else, like a forgotten password,
// is a paper that comes up over it.
export default function Book() {
  const { pathname } = useLocation()
  const pageRef = useRef<HTMLElement>(null)
  const photoRef = useRef<HTMLDivElement>(null)
  const open = useCurtain(pageRef)
  // Under a paper lies the first page, where you log in
  const current = Math.max(0, PAGES.findIndex(({ path }) => path === pathname))
  const { getReady, forget } = usePageTurn(photoRef, current)

  const reach = (event: SyntheticEvent) => {
    const link = (event.target as Element).closest('a')
    const next = PAGES.findIndex(({ path }) => path === link?.pathname)
    if (next !== -1 && next !== current) getReady(current, next)
  }

  return (
    <main ref={pageRef} className={`${styles.page} ${open ? styles.open : ''}`}>
      <div ref={photoRef} className={styles.photo} onPointerOver={reach} onFocus={reach} onInput={forget}>
        {PAGES.map(
          ({ path, photo, squarePhoto, tallPhoto, alt }, i) =>
            // the other pages wait until the curtain is open, so the first one loads faster
            (open || i === current) && (
              <picture key={path} className={i === current ? '' : styles.otherPage}>
                <source
                  media="(max-aspect-ratio: 6/5) and (min-aspect-ratio: 66/100) and (min-width: 31.25rem)"
                  srcSet={squarePhoto}
                />
                <source media="(max-aspect-ratio: 6/5)" srcSet={tallPhoto} />
                <img src={photo} alt={i === current ? alt : ''} />
              </picture>
            ),
        )}
        {isBare(pathname) && <Outlet />}
      </div>
      <Desk />
    </main>
  )
}
