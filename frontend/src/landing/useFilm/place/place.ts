export interface Box {
  left: number
  bottom: number
  width: number
}

interface Size {
  width: number
  height: number
}

export const FILLED = 0.22 // seconds
const LEAVE = 0.5
const ARRIVE = 1.1

// A film is as tall as the photo it starts on. Once the camera turns, only the lowest 16:9 of it is real.
const REAL = 9 / 16

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value))

const ease = (from: number, to: number, now: number) => {
  const way = clamp((now - from) / (to - from), 0, 1)
  return way * way * (3 - 2 * way)
}

const between = (a: Box, b: Box, way: number): Box => ({
  left: a.left + (b.left - a.left) * way,
  bottom: a.bottom + (b.bottom - a.bottom) * way,
  width: a.width + (b.width - a.width) * way,
})

// Only as much bigger as it takes to fill the window. It grows from the right, where the camera is going.
function fill({ left, bottom, width }: Box, window: Size): Box {
  const bigger = Math.max(width, window.width, window.height / REAL)
  return {
    left: clamp(left + width - bigger, window.width - bigger, 0),
    bottom: clamp(bottom, window.height, bigger * REAL),
    width: bigger,
  }
}

// Where the film lies in the window after so many seconds: first exactly on the photo it starts on, at the end exactly
// on the photo of the book. In between it always fills the window.
export function place(start: Box, book: Box | undefined, window: Size, seconds: number): Box {
  const filled = fill(start, window)
  const leaving = between(start, filled, ease(0, FILLED, seconds))
  return between(leaving, book ?? filled, ease(LEAVE, ARRIVE, seconds))
}
