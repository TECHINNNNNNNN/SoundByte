import { useCallback, useEffect, useLayoutEffect, useRef, type RefObject } from 'react'
import { prepareTurn } from '../prepareTurn/prepareTurn'
import { square, tall, wide, type Paper } from '../prepareTurn/paper/paper'
import { writing } from '../prepareTurn/writing/writing'

interface Turning extends NonNullable<ReturnType<typeof prepareTurn>> {
  name: string
  high: number
  /** 0 when the page lies on the right, 1 when it has turned. */
  progress: number
  target: number
  frame: number
}

// Turns the pages of the book: forward to a page further back in it, backward to an earlier one.
// `page` is the open one. The photos of all pages lie in `photoRef`, in the order of the book.
export function usePageTurn(photoRef: RefObject<HTMLElement | null>, page: number) {
  const lastPage = useRef(page)
  const current = useRef<Turning>(null)

  const stop = useCallback(() => {
    if (!current.current) return
    cancelAnimationFrame(current.current.frame)
    current.current.canvas.remove()
    current.current.close()
    current.current = null
  }, [])

  // It takes a moment, so this can already happen when the mouse is on the link.
  const getReady = useCallback(
    (from: number, to: number) => {
      const [low, high] = from < to ? [from, to] : [to, from]
      const photo = photoRef.current!
      const photos = photo.querySelectorAll<HTMLImageElement>(':scope > picture > img')
      const shows = ({ photo: { w, h } }: Paper) =>
        [low, high].every((i) => photos[i]?.complete && photos[i].naturalWidth === w && photos[i].naturalHeight === h)
      const paper = [wide, square, tall].find(shows) // none while they are still loading

      const name = `${low} ${high} ${paper?.photo.w} ${paper?.photo.h}`
      if (current.current?.name === name) return
      stop()
      if (!paper || matchMedia('(prefers-reduced-motion: reduce)').matches) return

      const { label, words } = writing(photo, paper.photo.w)
      const withWords = (pen: CanvasRenderingContext2D) => {
        label(pen)
        words(pen)
      }
      const turn = prepareTurn({
        paper,
        turning: photos[low],
        below: photos[high],
        writeOnTurning: from === low ? withWords : label,
        writeBelow: from === high ? withWords : label,
      })
      const progress = from === low ? 0 : 1
      if (turn) current.current = { ...turn, name, high, progress, target: progress, frame: 0 }
    },
    [photoRef, stop],
  )

  // They typed something, so a page that was ready is out of date.
  const forget = useCallback(() => {
    if (current.current?.frame === 0) stop()
  }, [stop])

  useLayoutEffect(() => {
    if (lastPage.current === page) return
    getReady(lastPage.current, page)
    lastPage.current = page

    const turn = current.current
    if (!turn) return
    turn.target = page === turn.high ? 1 : 0
    if (turn.frame) return // it's turning already, and goes back from where it is

    turn.draw(turn.progress)
    photoRef.current!.append(turn.canvas)

    let before = 0
    const step = (now: number) => {
      const way = (now - (before || now)) / turn.time
      before = now
      turn.progress = turn.target ? Math.min(1, turn.progress + way) : Math.max(0, turn.progress - way)
      turn.draw(turn.progress)
      if (turn.progress === turn.target && way) stop()
      else turn.frame = requestAnimationFrame(step)
    }
    turn.frame = requestAnimationFrame(step)
  }, [page, photoRef, getReady, stop])

  useEffect(() => stop, [stop])

  return { getReady, forget }
}
