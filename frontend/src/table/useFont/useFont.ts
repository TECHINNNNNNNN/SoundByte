import { useEffect, useState } from 'react'

const PATIENCE = 3000 // ms

// Tells when the handwriting can be written. It's measured to see what fits, so it waits for its font,
// but not forever.
export function useFont() {
  const [isIn, setIsIn] = useState(false)

  useEffect(() => {
    const done = () => setIsIn(true)
    document.fonts.load('1em Charm', 'Aก').then(done, done)
    const enough = setTimeout(done, PATIENCE)
    return () => clearTimeout(enough)
  }, [])

  return isIn
}
