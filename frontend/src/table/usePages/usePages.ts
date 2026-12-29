import { useState } from 'react'

// Splits a long list into pages, counted from 0
export function usePages<Item>(items: Item[], perPage: number, first = 0) {
  const [wanted, setWanted] = useState(first)
  const last = Math.max(0, Math.ceil(items.length / perPage) - 1)
  const page = Math.min(wanted, last) // The last page can disappear when something is thrown away

  return {
    page,
    last,
    shown: items.slice(page * perPage, (page + 1) * perPage),
    turn: (by: number) => setWanted(page + by),
  }
}
