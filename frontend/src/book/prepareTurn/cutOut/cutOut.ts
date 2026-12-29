import type { Point } from '../paper/paper'

export type Writing = (pen: CanvasRenderingContext2D) => void

export interface Box {
  left: number
  right: number
  top: number
  bottom: number
  width: number
  height: number
}

const FAR = 10_000

// The smallest box around these points, with some space around it.
export function box(points: Point[], space = 0): Box {
  const xs = points.map(([x]) => x)
  const ys = points.map(([, y]) => y)
  const left = Math.min(...xs) - space
  const right = Math.max(...xs) + space
  const top = Math.min(...ys) - space
  const bottom = Math.max(...ys) + space
  return { left, right, top, bottom, width: right - left, height: bottom - top }
}

interface Cut {
  outline?: Point[]
  /** How soft the edge is, in pixels. */
  soft?: number
  /** Draws on the photo before it's cut. */
  write?: Writing
}

// Cuts a piece out of the photo, along its outline.
export function cutOut(photo: HTMLImageElement, piece: Box, { outline, soft = 0, write }: Cut = {}) {
  const pen = sheetOf(piece)
  pen.drawImage(photo, 0, 0)
  write?.(pen)

  if (outline) {
    pen.globalCompositeOperation = 'destination-in'
    pen.drawImage(shape(piece, outline, soft), piece.left, piece.top)
  }
  return pen.canvas
}

function shape(piece: Box, outline: Point[], soft: number) {
  const pen = sheetOf(piece)
  if (soft) {
    // Safari can't blur on a canvas, but it can draw a soft shadow. So the shape itself is far off the canvas.
    pen.shadowColor = '#000'
    pen.shadowBlur = soft * 2
    pen.shadowOffsetX = FAR
    pen.translate(-FAR, 0)
  }
  pen.beginPath()
  outline.forEach(([x, y]) => pen.lineTo(x, y))
  pen.fill()
  return pen.canvas
}

function sheetOf({ left, top, width, height }: Box) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const pen = canvas.getContext('2d')!
  pen.translate(-left, -top)
  return pen
}
