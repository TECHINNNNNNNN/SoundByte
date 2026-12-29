import { useLayoutEffect, useState, type RefObject } from 'react'
import { fit } from '../fit/fit'

// Keeps the photo fitted to the window. It measures an empty box as big as the window, because on a phone
// the height that the browser reports changes when its address bar slides away.
export function useFit(windowRef: RefObject<HTMLElement | null>) {
  const [scene, setScene] = useState(() => fit(window.innerWidth, window.innerHeight))

  useLayoutEffect(() => {
    const box = windowRef.current!
    const measure = () => setScene(fit(box.clientWidth, box.clientHeight))
    measure()
    const watcher = new ResizeObserver(measure)
    watcher.observe(box)
    return () => watcher.disconnect()
  }, [windowRef])

  return scene
}
