import { bend, COLUMNS } from './bend/bend'
import { box, cutOut, type Box, type Writing } from './cutOut/cutOut'
import { lightBelow, lightOnPage } from './light/light'
import { paint, type Corner, type Mesh } from './paint/paint'
import type { Paper } from './paper/paper'

const ROWS = 8
const EYE = 5 // how many page widths away from the book you sit
const AWAY = 2.3 // radians, far enough to leave the screen of a phone
const BEHIND = 1.5 * Math.PI // radians, all the way behind the book

interface Turn {
  paper: Paper
  /** The page that turns, and the one below it. */
  turning: HTMLImageElement
  below: HTMLImageElement
  writeOnTurning: Writing
  writeBelow: Writing
}

// Gets a page ready to turn. draw(0) looks like the photo of the turning page, draw(1) like the one below it.
// Gives nothing back if the browser can't draw it.
export function prepareTurn({ paper, turning, below, writeOnTurning, writeBelow }: Turn) {
  const canvas = document.createElement('canvas')
  canvas.width = paper.photo.w
  canvas.height = paper.photo.h
  const painter = paint(canvas)
  if (!painter) return null

  const page = box(paper.page)
  const backside = box(paper.back)
  const book = box([...paper.page, ...(paper.lands ? paper.back : []), [paper.cover ?? page.left, page.top]])
  const middle = { x: paper.photo.w / 2, y: (page.top + page.bottom) / 2 }
  // seen from the front, a page that has landed is as wide as the one in the photo
  const landing = Math.acos(-backside.width / page.width)
  const swing = paper.lands ? landing : paper.cover ? BEHIND : AWAY

  const paw = paper.paw && preparePaw(turning, paper.paw)
  const pawAlone = paw && painter.picture(paw.alone)
  const pawWithShadow = paw && painter.picture(paw.withShadow)

  const write: Writing = (pen) => {
    if (paw) pen.drawImage(paw.emptyPaper, paw.place.left, paw.place.top)
    writeOnTurning(pen)
  }
  const plain = colorsOf(turning, backside)
  // the ink shines through old paper a little
  const shineThrough: Writing = (pen) => {
    write(pen)
    pen.globalAlpha = 0.8
    pen.drawImage(plain, page.left, page.top, page.width, page.height)
    pen.globalAlpha = 1
  }

  const front = painter.picture(cutOut(turning, page, { outline: paper.page, write }))
  const back = painter.picture(
    paper.lands
      ? cutOut(turning, backside, { outline: paper.back })
      : cutOut(turning, page, { outline: paper.page, write: shineThrough }),
  )
  const under = painter.picture(cutOut(below, book, { write: writeBelow }))

  const sheet = (progress: number, side: 'front' | 'back'): Mesh => {
    // it comes closer to you while it turns, and is as flat as the photo again when it lands
    const depth = paper.lands ? 1 - after(0.6, progress) ** 2 : 1
    const landed = side === 'back' && paper.lands ? after(0.7, progress) : 0
    const corners: Corner[] = []

    for (let row = 0; row <= ROWS; row++) {
      const v = row / ROWS
      bend(progress, swing, v).forEach(({ x, z, angle }, i) => {
        const u = i / COLUMNS
        const near = EYE / (EYE - z * depth)
        corners.push([
          middle.x + (page.left + x * page.width - middle.x) * near,
          middle.y + (page.top + v * page.height - middle.y) * near,
          z * page.width,
          near,
          side === 'back' && paper.lands ? 1 - u : u,
          v,
          mix(lightOnPage(angle, side), 1, landed),
        ])
      })
    }
    return { columns: COLUMNS, corners }
  }

  const bookBelow = (progress: number): Mesh => {
    const columns = 80
    const shape = bend(progress, swing)
    const across = Array.from({ length: columns + 1 }, (_, i) => {
      const x = book.left + (i / columns) * book.width
      const light = lightBelow((x - page.left) / page.width, shape)
      return { x, u: i / columns, light: mix(light, 1, after(0.65, progress)) }
    })
    const line = (v: number) =>
      across.map(({ x, u, light }): Corner => [x, book.top + v * book.height, 0, 1, u, v, light])
    return { columns, corners: [...line(0), ...line(1)] }
  }

  const drawPage = (progress: number) => {
    const opacity = paper.lands || paper.cover ? 1 : 1 - after(0.75, progress)
    painter.draw(front, sheet(progress, 'front'), { side: 'front', opacity })
    painter.draw(back, sheet(progress, 'back'), { side: 'back', opacity })
  }

  return {
    canvas,
    /** How long it takes, in ms. Going behind the book is further. */
    time: paper.cover ? 1200 : 800,
    draw(progress: number) {
      const behind = bend(progress, swing)[1].z < 0
      painter.clear()
      if (behind) drawPage(progress)
      painter.draw(under, bookBelow(progress))
      if (!behind) drawPage(progress)

      if (!paw) return
      // the shadow of her paw stays on the page until it slides out
      painter.draw(pawWithShadow!, flat(paw.place), { opacity: Math.max(0, 1 - progress / 0.1) })
      painter.draw(pawAlone!, flat(paw.place))
    },
    close: painter.close,
  }
}

// The colors of this part of the photo without any details, in 8 x 8 pixels.
function colorsOf(photo: HTMLImageElement, { left, top, width, height }: Box) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 8
  canvas.getContext('2d')!.drawImage(photo, left, top, width, height, 0, 0, 8, 8)
  return canvas
}

// Her paw stays where it is, and the page has empty paper where the paw and its shadow were.
function preparePaw(photo: HTMLImageElement, { outline, withShadow, emptyBelow }: NonNullable<Paper['paw']>) {
  const place = box(withShadow, 20)
  const lower = { ...place, top: place.top + emptyBelow, bottom: place.bottom + emptyBelow }
  return {
    place,
    alone: cutOut(photo, place, { outline, soft: 1.5 }),
    withShadow: cutOut(photo, place, { outline: withShadow, soft: 7 }),
    emptyPaper: cutOut(photo, lower, { outline: withShadow.map(([x, y]) => [x, y + emptyBelow]), soft: 7 }),
  }
}

const flat = ({ left, right, top, bottom }: Box): Mesh => ({
  columns: 1,
  corners: [
    [left, top, 0, 1, 0, 0, 1],
    [right, top, 0, 1, 1, 0, 1],
    [left, bottom, 0, 1, 0, 1, 1],
    [right, bottom, 0, 1, 1, 1, 1],
  ],
})

const mix = (a: number, b: number, part: number) => a * (1 - part) + b * part

// 0 until `start`, then softly up to 1 at the end of the turn.
function after(start: number, progress: number) {
  const t = Math.max(0, (progress - start) / (1 - start))
  return t * t * (3 - 2 * t)
}
