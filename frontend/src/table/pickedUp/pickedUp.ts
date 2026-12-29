// Every paper has its own address, so Back puts it down again. Links between them carry how many you've picked up
// since the bare table, or nothing when you came straight to a paper, from an email for example.
export interface PaperState {
  keepPlace?: boolean
  papers?: number
}

export const TABLE = '/dashboard'

// Someone who types the address may write /Dashboard/, and that opens the table too
export const isTable = (pathname: string) => pathname.toLowerCase().replace(/\/+$/, '') === TABLE

export const pickedUp = (pathname: string, state: PaperState | null) => (isTable(pathname) ? 0 : state?.papers)

// What a link to the next paper carries. The table behind it doesn't scroll.
export function nextState(pathname: string, state: PaperState | null): PaperState {
  const papers = pickedUp(pathname, state)
  return { keepPlace: true, ...(papers !== undefined && { papers: papers + 1 }) }
}
