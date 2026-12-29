import type { Writing } from '../cutOut/cutOut'

interface Word {
  text: string
  font: string
  color: string
  x: number
  /** The middle of the letters. */
  y: number
  /** Where the box ends, because a long email doesn't run out of it. */
  end: number
}

// Copies what lies on the photo, so it turns with the page: the words people typed, a problem in red, and "show".
// `width` is how many pixels wide the photo is.
export function writing(photo: HTMLElement, width: number): { label: Writing; words: Writing } {
  const frame = photo.getBoundingClientRect()
  const scale = width / frame.width

  const place = (rect: DOMRect) => ({
    x: (rect.left - frame.left) * scale,
    y: (rect.top - frame.top) * scale,
    w: rect.width * scale,
    h: rect.height * scale,
  })
  const pen = (element: Element) => {
    const { fontWeight, fontSize, fontFamily, color, paddingLeft } = getComputedStyle(element)
    return {
      font: `${fontWeight} ${parseFloat(fontSize) * scale}px ${fontFamily}`,
      color,
      indent: parseFloat(paddingLeft) * scale,
    }
  }

  const labels = [...photo.querySelectorAll<HTMLImageElement>('button > img')].map((image) => ({
    image,
    ...place(image.getBoundingClientRect()),
  }))

  const typed = [...photo.querySelectorAll('input')].map((input): Word => {
    const { font, color, indent } = pen(input)
    const { x, y, w, h } = place(input.getBoundingClientRect())
    const text = input.type === 'password' ? '•'.repeat(input.value.length) : input.value
    return { text, font, color, x: x + indent, y: y + h / 2, end: x + w - indent }
  })

  const problems = [...photo.querySelectorAll('[role=alert]')].flatMap((problem) => {
    const { font, color } = pen(problem)
    const text = problem.firstChild
    // word by word, because it's more than one line
    return [...(text?.textContent ?? '').matchAll(/\S+/g)].map(({ 0: word, index }): Word => {
      const range = document.createRange()
      range.setStart(text!, index)
      range.setEnd(text!, index + word.length)
      const { x, y, w, h } = place(range.getBoundingClientRect())
      return { text: word, font, color, x, y: y + h / 2, end: x + w * 2 }
    })
  })

  return {
    label: (canvas) => labels.forEach(({ image, x, y, w, h }) => canvas.drawImage(image, x, y, w, h)),
    words: (canvas) =>
      [...typed, ...problems].forEach(({ text, font, color, x, y, end }) => {
        canvas.save()
        canvas.beginPath()
        canvas.rect(x, y - 200, end - x, 400)
        canvas.clip()
        canvas.font = font
        canvas.fillStyle = color
        const { fontBoundingBoxAscent: up, fontBoundingBoxDescent: down } = canvas.measureText(text)
        canvas.fillText(text, x, y + (up - down) / 2)
        canvas.restore()
      }),
  }
}
