import { createContext } from 'react'

// The id of a paper's title, so a screen reader can call the paper by it. For a moment there can be two papers.
export const TitleId = createContext<string | undefined>(undefined)
