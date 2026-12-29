import { Link, useLocation, type LinkProps } from 'react-router-dom'
import { nextState } from '../pickedUp/pickedUp'

// A link that picks up a paper
export default function PaperLink(props: Omit<LinkProps, 'state'>) {
  const { pathname, state } = useLocation()
  return <Link {...props} state={nextState(pathname, state)} />
}
