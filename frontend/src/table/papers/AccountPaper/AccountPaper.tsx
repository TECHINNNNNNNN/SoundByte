import { useEffect } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../../../context/AuthContext'
import { Fact, Title, Tools } from '../../Lines/Lines'
import { useTable } from '../../TableContext/TableContext'
import Tool from '../../Tool/Tool'
import Plan from './Plan/Plan'

// Who you are, your plan and how much of it is left
export default function AccountPaper() {
  const { user, logout } = useAuth()
  const { lookUp } = useTable().myPlan
  const { state } = useLocation()
  const navigate = useNavigate()

  // What's left changes with every episode and every answer
  useEffect(() => {
    lookUp()
  }, [lookUp])

  const leave = async () => {
    await logout()
    navigate('/login', { replace: true })
  }

  return (
    <>
      <Title>{user?.name || 'Your account'}</Title>
      <Fact>{user?.email ?? ''}</Fact>
      {/* Someone who came for Pro lands here when the payment page didn't open */}
      <Plan firstTrouble={state?.trouble} />
      <Tools>
        <Tool drawing="pencil" to="/profile/name">
          Change name
        </Tool>
        <Tool drawing="out" onClick={leave}>
          Log out
        </Tool>
        <Tool drawing="bin" to="/profile/delete">
          Delete account
        </Tool>
      </Tools>
    </>
  )
}
