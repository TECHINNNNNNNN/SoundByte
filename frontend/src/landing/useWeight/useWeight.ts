import { useLayoutEffect, type RefObject } from 'react'
import Lenis from 'lenis'
import { swing } from './swing/swing'

// Makes the page feel heavy: it glides to a stop, and what hangs on it swings when you scroll fast.
export function useWeight(pageRef: RefObject<HTMLElement | null>) {
  // the layout kind, so the gliding stops before the next page opens
  useLayoutEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return

    // Every frame it covers 8% of the way that's left.
    // Without smoothKeyboard, keys do nothing while the page still glides.
    const lenis = new Lenis({ lerp: 0.08, anchors: true, smoothKeyboard: true })
    let hanging = { angle: 0, speed: 0 }
    let lastTime = 0
    let lastScroll = lenis.scroll

    let frame = requestAnimationFrame(function move(time) {
      lenis.raf(time)

      const seconds = Math.min(Math.max(time - lastTime, 1), 50) / 1000
      const next = swing(hanging, (lenis.scroll - lastScroll) / seconds, seconds)
      if (next.angle !== hanging.angle) pageRef.current?.style.setProperty('--swing', `${next.angle.toFixed(2)}deg`)

      hanging = next
      lastTime = time
      lastScroll = lenis.scroll
      frame = requestAnimationFrame(move)
    })

    return () => {
      cancelAnimationFrame(frame)
      lenis.destroy()
    }
  }, [pageRef])
}
