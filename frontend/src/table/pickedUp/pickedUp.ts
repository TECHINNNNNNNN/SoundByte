// Every paper has its own address, so Back puts it down again. Links between them carry how many you've picked up
// since you had none, or nothing when you came straight to a paper, from an email for example.
export interface PaperState {
  keepPlace?: boolean
  papers?: number
}

export const TABLE = '/dashboard'
export const LOG_IN = '/login'

const WITHOUT_PAPER = [TABLE, LOG_IN, '/register']

// The table, or a page of the account book, with nothing on top.
// Someone who types the address may write /Dashboard/, and that opens the table too.
export const isBare = (pathname: string) => WITHOUT_PAPER.includes(pathname.toLowerCase().replace(/\/+$/, ''))

export const pickedUp = (pathname: string, state: PaperState | null) => (isBare(pathname) ? 0 : state?.papers)

// What a link to the next paper carries. What's behind it doesn't scroll.
export function nextState(pathname: string, state: PaperState | null): PaperState {
  const papers = pickedUp(pathname, state)
  return { keepPlace: true, ...(papers !== undefined && { papers: papers + 1 }) }
}
