import type { Spot } from '../../whereItLies/whereItLies'

/** The paper in your hand, in px of the window. `top` is negative when you have scrolled down. */
interface InHand {
  middle: number
  top: number
  width: number
  height: number
}

// How a paper has to move, shrink and turn to lie on its spot with its top edge on the edge of the spot.
// What's longer than the spot is cut off at the bottom. Everything turns and shrinks around the middle of the window.
export function layOn(spot: Spot, paper: InHand, window: { width: number; height: number }) {
  const scale = spot.width / paper.width
  const above = Math.max(-paper.top, 0) // scrolled out of the window
  const cut = Math.max(paper.height - above - spot.height / scale, 0)

  const turn = (spot.angle * Math.PI) / 180
  const right = (paper.middle - window.width / 2) * scale
  const down = (paper.top + above - window.height / 2) * scale
  return {
    x: spot.x - window.width / 2 - (right * Math.cos(turn) - down * Math.sin(turn)),
    y: spot.y - window.height / 2 - (right * Math.sin(turn) + down * Math.cos(turn)),
    scale,
    cut,
  }
}
