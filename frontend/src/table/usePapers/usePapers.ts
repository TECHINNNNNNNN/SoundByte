import { useContext } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { HomeContext } from '../HomeContext/HomeContext'
import { nextState, pickedUp } from '../pickedUp/pickedUp'

// Picks papers up and puts them back
export function usePapers() {
  const { pathname, state } = useLocation()
  const navigate = useNavigate()
  const home = useContext(HomeContext)
  const papers = pickedUp(pathname, state)
  const instead = { replace: true, state: { ...state, keepPlace: true } }

  // Saving takes a moment. Someone who put this paper away meanwhile stays where they are now.
  const ifStillHere = (go: () => void) => {
    if (window.location.pathname === pathname) go()
  }

  return {
    pickUp: (to: string) => ifStillHere(() => navigate(to, { state: nextState(pathname, state) })),
    // Going back leaves nothing behind in the history. Someone who came straight to this paper has nowhere to go back to.
    putBack: () => ifStillHere(() => (papers ? navigate(-papers) : navigate(home, instead))),
    turnBack: (to: string) => ifStillHere(() => (papers && papers > 1 ? navigate(-1) : navigate(to, instead))),
  }
}
