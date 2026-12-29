import { useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import book from '../../book/Book/Book.module.css'
import signUpPhoto from '../../book/SignUp/book.webp'
import { place, FILLED } from './place/place'
import styles from './useFilm.module.css'

// The films were made for the wide photos.
const FITS = '(min-aspect-ratio: 4/3) and (prefers-reduced-motion: no-preference)'
const LONGEST = 3000 // ms

// Is most of the window covered by the photo? Not if you have scrolled away from it.
function inView({ left, right, top, bottom }: DOMRect) {
  const wide = Math.min(right, window.innerWidth) - Math.max(left, 0)
  const high = Math.min(bottom, window.innerHeight) - Math.max(top, 0)
  return wide > 0 && high > 0 && wide * high > 0.85 * window.innerWidth * window.innerHeight
}

// The way to the sign-up page: the camera turns from the photo with the link in it to the old cat at her desk.
// The film loads when `load` is true. What you get back plays it and opens the page. If it says false, it can't be
// played now, and the link has to open the page itself.
export function useFilm(file: string, load: boolean) {
  const navigate = useNavigate()
  const filmRef = useRef<HTMLVideoElement>(null)

  useEffect(() => {
    if (!load || !matchMedia(FITS).matches) return

    const film = document.createElement('video')
    film.className = styles.film
    film.muted = true
    film.playsInline = true
    film.preload = 'auto'
    film.ariaHidden = 'true'
    film.src = file
    filmRef.current = film

    // the film ends on this photo, so it has to be there in time
    new Image().src = signUpPhoto
  }, [file, load])

  return (link: HTMLAnchorElement) => {
    const film = filmRef.current
    const start = link.offsetParent!.getBoundingClientRect()
    const ready = film?.readyState === HTMLMediaElement.HAVE_ENOUGH_DATA
    if (!film || !ready || !matchMedia(FITS).matches || !inView(start)) return false
    if (film.isConnected) return true

    const { pathname, search } = link
    const shape = film.videoHeight / film.videoWidth
    const started = performance.now()
    let opened = false
    const open = () => {
      if (!opened) navigate(pathname + search)
      opened = true
    }

    const step = () => {
      // they already went somewhere else
      if (opened && location.pathname !== pathname) return film.remove()

      const photo = document.querySelector(`.${book.photo}`)
      const size = { width: window.innerWidth, height: window.innerHeight }
      const { left, bottom, width } = place(start, photo?.getBoundingClientRect(), size, film.currentTime)
      film.style.transform = `translate(${left}px, ${bottom - width * shape}px) scale(${width / film.videoWidth})`

      // the page opens behind the film, as soon as that fills the window
      const over = film.ended || performance.now() - started > LONGEST
      if (over || film.currentTime > FILLED) open()

      if (over && photo && getComputedStyle(photo.parentElement!).opacity === '1') {
        film.classList.add(styles.over)
        film.ontransitionend = () => film.remove()
      } else requestAnimationFrame(step)
    }

    step()
    document.body.append(film)
    film.play().catch(() => {
      film.remove()
      open()
    })
    return true
  }
}
