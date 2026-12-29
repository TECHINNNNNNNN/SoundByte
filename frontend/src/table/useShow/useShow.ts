import { useState } from 'react'
import { useParams } from 'react-router-dom'
import { useTable } from '../TableContext/TableContext'

// The show in the address of this paper, or undefined if we don't have it.
// It stays readable while the paper fades away after the show was thrown away.
export function useShow() {
  const { digestId } = useParams()
  const { shows } = useTable().myShows
  const found = shows?.find(({ id }) => id === digestId)

  const [last, setLast] = useState(found)
  if (found && found !== last) setLast(found)
  return found ?? (last?.id === digestId ? last : undefined)
}
