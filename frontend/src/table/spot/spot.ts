/** Left, top, width and height in units of the photo. */
export type Box = [number, number, number, number]

// The same box in pixels of the screen
export const spot = (scale: number, [left, top, width, height]: Box) => ({
  left: left * scale,
  top: top * scale,
  width: width * scale,
  height: height * scale,
})
