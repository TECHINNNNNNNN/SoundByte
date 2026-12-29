import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const read = (name) => readFileSync(new URL(name, import.meta.url))
const bookCss = read('../Book/Book.module.css').toString()
const formCss = read('./BookForm.module.css').toString()

// a WebP file keeps its width and height in bytes 26 to 29
const size = (photo) => ({ w: photo.readUInt16LE(26) & 0x3fff, h: photo.readUInt16LE(28) & 0x3fff })

// where the things are: on the wide photo before this line of the CSS, on the tall one after it
const layout = (css, shape) => css.split('@media (max-aspect-ratio: 6/5)')[shape === 'wide' ? 0 : 1]

const spots = (css) =>
  [...css.matchAll(/\.(\w+) \{([^}]*--x[^}]*)\}/g)].map(([, name, block]) => ({
    name,
    ...Object.fromEntries([...block.matchAll(/--(\w+): (\d+);/g)].map(([, key, value]) => [key, Number(value)])),
  }))

// "Forgot password?" may lie next to the word Password, but not on the box people type in
const onlyBox = (spot) => ({ ...spot, y: spot.y + spot.h - spot.box, h: spot.box })

const apart = (a, b) => a.x + a.w <= b.x || b.x + b.w <= a.x || a.y + a.h <= b.y || b.y + b.h <= a.y

for (const [page, own] of [['SignUp', ['name', 'logIn']], ['LogIn', ['forgot', 'signUp']]]) {
  const pageCss = read(`../${page}/${page}.module.css`).toString()

  for (const [shape, file] of [['wide', 'book.webp'], ['tall', 'book-tall.webp']]) {
    const photo = read(`../${page}/${file}`)
    const { w, h } = size(photo)

    test(`${page}: everything is on the ${shape} photo and nothing overlaps`, () => {
      const things = [...spots(layout(formCss, shape)), ...spots(layout(pageCss, shape))]
        .filter(({ name }) => name !== 'show') // this one belongs inside the password box
        .map((spot) => (page === 'LogIn' && spot.name === 'password' ? onlyBox(spot) : spot))
      assert.deepEqual(
        things.map(({ name }) => name).sort(),
        ['email', 'password', 'seal', 'problem', 'google', 'github', ...own].sort()
      )

      things.forEach((one, i) => {
        assert.ok(one.x + one.w <= w && one.y + one.h <= h, one.name)
        things.slice(i + 1).forEach((other) => assert.ok(apart(one, other), `${one.name} and ${other.name}`))
      })
    })

    test(`${page}: the page knows the size of the ${shape} photo, which is under 1 MB`, () => {
      assert.ok(bookCss.includes(`width: calc(var(--pixel) * ${w});`))
      assert.ok(bookCss.includes(`height: calc(var(--pixel) * ${h});`))
      assert.ok(photo.length < 1_000_000)
    })
  }

  test(`${page}: the square photo is the tall one with --side pixels of wall at the left and right`, () => {
    const photo = read(`../${page}/book-square.webp`)
    const tall = size(read(`../${page}/book-tall.webp`))
    const side = Number(bookCss.match(/--side: (\d{2,});/)[1])
    assert.deepEqual(size(photo), { w: side + tall.w + side, h: tall.h })
    assert.ok(photo.length < 1_000_000)
  })

  test(`${page}: a thumb fits in the boxes and on the seal on a phone`, () => {
    // a phone shows 1360 pixels of the photo next to each other
    const onPhone = (pixels) => (pixels / 1360) * 390
    const things = [...spots(layout(formCss, 'tall')), ...spots(layout(pageCss, 'tall'))]
    for (const { name, box, h } of things) if (box || name === 'seal') assert.ok(onPhone(box ?? h) >= 44, name)
  })
}
