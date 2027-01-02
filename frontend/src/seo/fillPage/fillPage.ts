import { splitLinks } from '../../book/papers/PrivacyPaper/splitLinks/splitLinks.ts'
import type { Page } from '../pages/pages.ts'

const safe = (text: string) =>
  text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;')

const withLinks = (line: string) =>
  splitLinks(line)
    .map(({ text, link }) => (link ? `<a href="${safe(link)}">${safe(text)}</a>` : safe(text)))
    .join('')

// Takes the finished front page and puts the words of another page in it.
export function fillPage(frontPage: string, { path, title, description, heading, lines }: Page, site: string) {
  const words = lines.map((line) => `<p>${withLinks(line.replaceAll('{site}', site))}</p>`)

  const changes: [RegExp, string][] = [
    [/(?<=<title>).*?(?=<\/title>)/s, safe(title)],
    [/(?<=<meta\s+name="description"\s+content=").*?(?=")/s, safe(description)],
    [/(?<=<meta\s+property="og:title"\s+content=").*?(?=")/s, safe(title)],
    [/(?<=<meta\s+property="og:description"\s+content=").*?(?=")/s, safe(description)],
    [/(?<=<link\s+rel="canonical"\s+href=").*?(?=")/s, `https://${site}${path}`],
    [/<h1>.*<\/p>/s, [`<h1>${safe(heading)}</h1>`, ...words].join('\n      ')],
  ]

  return changes.reduce((page, [place, text]) => {
    if (!place.test(page)) throw new Error(`index.html has no place for ${place}`)
    return page.replace(place, () => text)
  }, frontPage)
}
