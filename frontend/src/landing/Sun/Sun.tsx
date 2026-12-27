import { useEffect, useRef } from 'react'
import styles from './Sun.module.css'
import { follow } from './follow/follow'

// Sun through leaves. It follows the mouse and gets brighter over things you can press.
export default function Sun() {
  const sunRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const sun = sunRef.current
    if (!sun) return

    let mouse = { x: 0, y: 0 }
    let light = mouse
    let lastTime = 0
    let frame = 0

    const draw = (time: number) => {
      const passed = Math.min(Math.max(time - lastTime, 0), 50)
      lastTime = time
      light = { x: follow(light.x, mouse.x, passed), y: follow(light.y, mouse.y, passed) }
      sun.style.transform = `translate(${light.x}px, ${light.y}px)`

      // the leaves stay where they are on the wall and only stir in the wind
      const windX = 7 * Math.sin(time / 1100) + 2 * Math.sin(time / 430)
      const windY = 4 * Math.sin(time / 770)
      sun.style.maskPosition = `0 0, ${windX - light.x}px ${windY - light.y - window.scrollY}px`

      frame = requestAnimationFrame(draw)
    }

    const move = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse') return
      mouse = { x: event.clientX, y: event.clientY }
      if (frame) return
      light = mouse
      frame = requestAnimationFrame(draw)
      sun.classList.add(styles.shining)
    }

    const over = (event: PointerEvent) => {
      const thing = event.target instanceof Element && event.target.closest('a, button')
      sun.classList.toggle(styles.bright, Boolean(thing))
    }

    const leave = () => {
      cancelAnimationFrame(frame)
      frame = 0
      sun.classList.remove(styles.shining, styles.bright)
    }

    const page = document.documentElement
    page.addEventListener('pointermove', move)
    page.addEventListener('pointerover', over)
    page.addEventListener('pointerleave', leave)
    return () => {
      leave()
      page.removeEventListener('pointermove', move)
      page.removeEventListener('pointerover', over)
      page.removeEventListener('pointerleave', leave)
    }
  }, [])

  return <div ref={sunRef} className={styles.sun} />
}
