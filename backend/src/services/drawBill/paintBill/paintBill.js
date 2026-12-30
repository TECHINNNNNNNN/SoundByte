import { fileURLToPath } from 'node:url'
import { createCanvas, GlobalFonts, ImageData, loadImage, Path2D } from '@napi-rs/canvas'
import { breakLines } from '../breakLines/breakLines.js'
import { handwriting } from '../handwriting/handwriting.js'
import { hills } from '../hills/hills.js'
import { wear } from '../wear/wear.js'

const file = name => fileURLToPath(new URL(name, import.meta.url))
GlobalFonts.registerFromPath(file('./Charm-Regular.ttf'), 'Charm')

// The table with an empty bill on it. Everything above the bill stays as it is in the photo.
const table = await loadImage(file('./table.jpg'))
const BILL_TOP = 770

// Where people can write on the bill, and the size of the letters. The photo was taken at a
// slight angle, so the bill gets a little wider towards the bottom. spot() says where a line is.
const WIDTH = 448
const HEIGHT = 318
const LETTER = 31
const spot = y => ({
  left: 126 - (y / HEIGHT) * 21.9,
  top: 858.1 + (y / HEIGHT) * 697.7,
  scale: 2.155 + (y / HEIGHT) * 0.088
})

// Ink runs thinner here and there. A pencil skips the dips in the paper.
const flow = hills(9)
const grain = hills(11)
const press = hills(6)
const INK = {
  by: 4.2,
  bend: 0.0124,
  strength: (ink, x, y) => ink * Math.min(1, 1.7 - 1.5 * flow(x * 0.0285, y * 0.057, 2))
}
const PEN = { ...INK, color: '#1f1a18' }
const RED_PEN = { ...INK, color: '#ab1f18' }
const PENCIL = {
  by: 6,
  bend: 0.0133,
  blur: 1.18,
  color: '#424244',
  strength: (ink, x, y) => ink < 0.02 ? 0
    : 1.5 * ink + 2.4 * grain(x * 0.222, y * 0.222, 2) + 0.6 * press(x * 0.0104, y * 0.0149, 2) - 2.05
}

const ruler = createCanvas(1, 1).getContext('2d')
ruler.font = '100px Charm'
const { fontBoundingBoxAscent, fontBoundingBoxDescent } = ruler.measureText('x')
const TO_BASELINE = (fontBoundingBoxAscent - fontBoundingBoxDescent) / 200 // From the middle of a line, in em

const widthOf = (sign, size) => {
  ruler.font = `${size}px Charm`
  return ruler.measureText(sign).width
}

const measured = (text, size) => handwriting(text).map(word => {
  if (word === ' ') return { width: widthOf(' ', size) + 0.06 * size }
  const letters = word.letters.map(letter => ({ ...letter, width: widthOf(letter.sign, size) + letter.space * size }))
  return { ...word, letters, width: letters.reduce((sum, { width }) => sum + width, 0) }
})

// Thai has marks above and below its letters, so its lines need more room
const lineHeight = text => (/[ก-๙]/.test(text) ? 1.52 : 1.28)

const lean = (ctx, { hop = 0, lean = 0, size = 1 }, letterSize) => {
  ctx.translate(0, hop * letterSize)
  ctx.rotate((lean * Math.PI) / 180)
  ctx.scale(size, size)
}

// Writes a text and says how high it is, and where its last line ends
function write(ctx, text, { x = 0, y, size = LETTER, high = lineHeight(text), most = 1, thick = 0.03 }) {
  const lines = breakLines(measured(text, size), WIDTH, most, { sign: '…', width: widthOf('…', size) })
  let at = x

  lines.forEach((line, i) => {
    const { left, top, scale } = spot(y + (i + 0.5) * high * size)
    ctx.save()
    ctx.translate(left, top)
    ctx.scale(scale, scale)
    ctx.font = `${size}px Charm`
    ctx.lineWidth = thick * size
    ctx.lineJoin = 'round'

    at = x
    for (const part of line) {
      ctx.save()
      ctx.translate(at + part.width / 2, 0)
      lean(ctx, part, size)
      let letterAt = -part.width / 2
      for (const letter of part.letters ?? []) {
        ctx.save()
        ctx.translate(letterAt + letter.width / 2, 0)
        lean(ctx, letter, size)
        ctx.fillText(letter.sign, -letter.width / 2, TO_BASELINE * size)
        ctx.strokeText(letter.sign, -letter.width / 2, TO_BASELINE * size)
        ctx.restore()
        letterAt += letter.width
      }
      ctx.restore()
      at += part.width
    }
    ctx.restore()
  })

  return { lines: lines.length, height: lines.length * high * size, end: at }
}

const TRIANGLE = new Path2D('M4 2.4C4.4 8 3.7 13 4.2 18.8 9 16.4 13.6 13.6 17.8 10.4 13.4 7.4 8.8 4.8 3.6 2.6')

// The word Listen, underlined, with a triangle in front of it
function writeListen(ctx) {
  const y = HEIGHT - 1.7 * LETTER
  const start = 1.35 * LETTER
  const { end } = write(ctx, 'Listen', { x: start, y: y + 0.13 * LETTER, thick: 0.02 })

  const { left, top, scale } = spot(y + 0.85 * LETTER)
  ctx.translate(left, top)
  ctx.scale(scale, scale)
  ctx.lineCap = ctx.lineJoin = 'round'

  ctx.save()
  ctx.translate(0, -0.5 * LETTER)
  ctx.scale((0.95 * LETTER) / 20, (0.95 * LETTER) / 20)
  ctx.lineWidth = 1.7
  ctx.stroke(TRIANGLE)
  ctx.restore()

  const across = percent => start + (percent / 100) * (end - start)
  const down = n => (0.56 + 0.05 * n) * LETTER
  ctx.lineWidth = 0.1 * LETTER
  ctx.beginPath()
  ctx.moveTo(across(1), down(3.6))
  ctx.bezierCurveTo(across(22), down(1.6), across(46), down(4.8), across(66), down(2.8))
  ctx.bezierCurveTo(across(80), down(1.7), across(92), down(2.6), across(99), down(3.4))
  ctx.stroke()
}

// All at once, because blurring letter by letter takes twenty times as long
function blurred(canvas, by) {
  const ctx = createCanvas(canvas.width, canvas.height).getContext('2d')
  ctx.filter = `blur(${by}px)`
  ctx.drawImage(canvas, 0, 0)
  return ctx
}

// Writes a show's bill on the photo of the table, and returns it as a JPG
export async function paintBill({ name, hook = '', facts = [] }) {
  const picture = createCanvas(table.width, table.height)
  const photo = picture.getContext('2d')
  photo.drawImage(table, 0, 0)
  photo.globalCompositeOperation = 'multiply' // Like real ink, it can only make the paper darker

  // Each pen writes on a clean sheet of glass, which is then laid on the photo
  const use = (pen, writeWith) => {
    const glass = createCanvas(table.width, table.height - BILL_TOP)
    const ctx = glass.getContext('2d')
    ctx.translate(0, -BILL_TOP)
    ctx.fillStyle = ctx.strokeStyle = pen.color
    const result = writeWith(ctx)
    ctx.resetTransform()

    const letters = (pen.blur ? blurred(glass, pen.blur) : ctx).getImageData(0, 0, glass.width, glass.height)
    const worn = wear(letters, pen)
    ctx.putImageData(new ImageData(worn, glass.width, glass.height), 0, 0)
    photo.drawImage(glass, 0, BILL_TOP)
    return result
  }

  const title = use(PEN, ctx => write(ctx, name, {
    // An English name over a Thai hook needs the room too
    y: 0, size: 1.3 * LETTER, high: lineHeight(name + hook) - 0.03, most: 2, thick: 0.035
  }))

  use(PENCIL, ctx => {
    let y = title.height + 0.1 * LETTER
    y += write(ctx, hook, { y, most: title.lines === 1 ? 2 : 1 }).height + 0.4 * LETTER
    for (const fact of facts) {
      write(ctx, fact, { y: y + 0.13 * LETTER, high: 1.28 })
      y += 1.41 * LETTER
    }
  })

  use(RED_PEN, writeListen)
  return picture.encode('jpeg', 84)
}
