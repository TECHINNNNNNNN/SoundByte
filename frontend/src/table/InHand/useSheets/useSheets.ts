import { useEffect, useState, type ReactNode } from 'react'
import { useLocation, useOutlet } from 'react-router-dom'
import { isTable } from '../../pickedUp/pickedUp'
import { turn, type Sheet } from '../turn/turn'

const GONE = 300 // ms, a little longer than a sheet takes to fade away

// The sheets in your hand: the one of this address, and the ones before it while they fade away
export function useSheets() {
  const { pathname } = useLocation()
  const content = useOutlet()
  const [sheets, setSheets] = useState<Sheet<ReactNode>[]>([])

  const top = sheets.find(({ isLeaving }) => !isLeaving)
  const path = isTable(pathname) ? undefined : pathname
  if (top?.path !== path) {
    setSheets(turn(sheets, path === undefined ? null : { path, content }))
  } else if (top && top.content !== content) {
    setSheets(sheets.map((sheet) => (sheet === top ? { ...top, content } : sheet)))
  }

  useEffect(() => {
    if (!sheets.some(({ isLeaving }) => isLeaving)) return
    const timer = setTimeout(() => setSheets((now) => now.filter(({ isLeaving }) => !isLeaving)), GONE)
    return () => clearTimeout(timer)
  }, [sheets])

  return sheets
}
