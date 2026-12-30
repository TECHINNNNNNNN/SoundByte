import { parsePartialJson } from 'ai'

// Reads a draft that's still being written. The last field could be half a word, so it waits until the next one starts.
// How often, the day and the time wait for each other, or "every week" would turn into "every Friday" before your eyes.
export async function draftSoFar(json) {
  const { value } = await parsePartialJson(json)
  const fields = Object.fromEntries(Object.entries(value ?? {}).slice(0, -1))
  if ('time' in fields) return fields

  const { frequency, weekday, ...others } = fields
  return others
}
