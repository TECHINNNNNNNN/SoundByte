import { asWritten } from '../../asWritten/asWritten.js'

const saysSomething = text => text === undefined || /[\p{L}\p{N}]/u.test(text)

// Null when what the model wrote isn't a new show: an exact copy of one that's on their table, or only a dash.
// It also works on half a show, so a copy never even gets onto the paper.
export function newShowOf(fields, shows) {
  const isCopy = shows.map(asWritten)
    .some(show => Object.entries(fields).every(([name, value]) => value === show[name]))
  const isAboutSomething = saysSomething(fields.title) && saysSomething(fields.searchQuery)
  return isCopy || !isAboutSomething ? null : fields
}
