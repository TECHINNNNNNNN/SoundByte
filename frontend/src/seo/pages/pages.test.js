import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { pages } from './pages.ts'

const read = (path) => readFileSync(new URL(path, import.meta.url)).toString().replace(/\s+/g, ' ')
const pageAt = (wanted) => pages.find(({ path }) => path === wanted)

test('every page has its own title and description, short enough for a search result', () => {
  for (const key of ['title', 'description']) {
    assert.equal(new Set(pages.map((page) => page[key])).size, pages.length, key)
  }
  for (const { path, title, description } of pages) {
    assert.ok(title.length <= 60, `${path} title: ${title.length}`)
    assert.ok(description.length <= 160, `${path} description: ${description.length}`)
  }
})

test('index.html says the same as the front page here', () => {
  const { title, description, heading, lines } = pageAt('/')
  const html = read('../../../index.html')
  for (const words of [`<title>${title}</title>`, `content="${description}"`, `<h1>${heading}</h1>`, `<p>${lines}</p>`]) {
    assert.ok(html.includes(words), words)
  }
})

test('robots read the same about page as people', () => {
  const stall = read('../../stall/Stall/Stall.tsx')
  for (const line of pageAt('/about').lines) assert.ok(stall.includes(line), line)
})

test('Vercel sends each page its own file, and everything else the front page', () => {
  const { routes } = JSON.parse(read('../../../vercel.json'))
  const afterFiles = routes.slice(routes.findIndex(({ handle }) => handle === 'filesystem') + 1)
  const fileFor = (path) => {
    const { src, dest } = afterFiles.find((route) => new RegExp(`^${route.src}$`).test(path))
    return path.replace(new RegExp(`^${src}$`), dest)
  }
  for (const { path } of pages) assert.equal(fileFor(path), path === '/' ? '/index.html' : `${path}.html`)
  for (const path of ['/dashboard', '/privacy/old', '/forgot-password']) assert.equal(fileFor(path), '/index.html')
})

test('every page is really in the app', () => {
  const app = read('../../App.tsx')
  for (const { path } of pages) assert.ok(app.includes(`path="${path}"`), path)
})
