import { createContext, useContext } from 'react'
import type { usePlan } from '../usePlan/usePlan'
import type { Player } from '../usePlayer/usePlayer'
import type { useShows } from '../useShows/useShows'
import type { useTalk } from '../useTalk/useTalk'
import type { Spot } from '../whereItLies/whereItLies'

interface OnTheTable {
  myShows: ReturnType<typeof useShows>
  myPlan: ReturnType<typeof usePlan>
  myTalk: ReturnType<typeof useTalk>
  player: Player
  /** Where the paper of this address lies on the table. */
  placeOf: (path: string) => Spot | null
}

export const TableContext = createContext<OnTheTable | null>(null)

// What the table and every paper on it share. Table fills it, and it stays while you pick up one paper after another.
export function useTable() {
  const table = useContext(TableContext)
  if (!table) throw new Error('useTable must be used on the table')
  return table
}
