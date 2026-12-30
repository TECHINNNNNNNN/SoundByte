import { knownPages } from './knownPages/knownPages.js'

// A name has no "[" in it and at most 300 letters, and an address has at most 2,000 pieces. Without those limits
// each "[" looked through everything behind it, and a few thousand of them kept the whole server busy for 10 seconds.
const LINK = /\[([^[\]\n]{1,300})\]\((https?:\/\/(?:\([^\s()]{0,300}\)|[^\s()]){1,2000})\)/g // Like [Name](https://...), and (these) may be in it
const UNFINISHED = /\[[^[\]\n]{0,300}(\](\((h(?:\([^\s()]{0,300}\)|[^\s()]){0,2000}(\([^\s()]{0,300})?)?)?)?$/

// Where a link starts that's still coming. It only looks behind the last whole one, because an odd bracket inside
// that could look like a start too.
const startOfUnfinished = text => {
  const whole = [...text.matchAll(LINK)].at(-1)
  const from = whole ? whole.index + whole[0].length : 0
  const start = text.slice(from).search(UNFINISHED)
  return start < 0 ? text.length : from + start
}

// Only lets links through to pages that the search really found, or that an earlier answer linked to. A web page can
// talk the model into writing any other address, even one with the person's shows in it. Of those only the name stays.
export function checkLinks(earlierAnswers = []) {
  const { add, find } = knownPages()
  add(earlierAnswers.flatMap(answer => [...answer.matchAll(LINK)].map(([, , url]) => url)))

  let waiting = ''
  let before = '' // The last two characters that went out

  // The page makes a link out of "](https", so that only goes out in the links we write ourselves. In any other text
  // it gets a space, also when the pieces only touch because something between them is gone.
  const write = (text, isOurs) => {
    const out = isOurs ? text : (before + text).replace(/(?<=\]\()(?=h)/g, ' ').slice(before.length)
    before = (before + out).slice(-2)
    return out
  }

  const check = text => {
    const [start, ...links] = text.split(LINK) // After the start: a name, an address, the text behind it, and so on
    let out = write(start)
    for (let i = 0; i < links.length; i += 3) {
      const [name, url, after] = links.slice(i, i + 3)
      const known = find(url)?.replaceAll('(', '%28').replaceAll(')', '%29') // Or the page thinks it ends there
      out += (known ? write(`[${name}](${known})`, true) : write(name)) + write(after)
    }
    return out
  }

  return {
    add,
    // Gives back what can go out now. The start of a link waits until the rest of it is there.
    pass(words) {
      waiting += words
      const ready = waiting.slice(0, startOfUnfinished(waiting))
      waiting = waiting.slice(ready.length)
      return check(ready)
    },
    rest: () => check(waiting)
  }
}
