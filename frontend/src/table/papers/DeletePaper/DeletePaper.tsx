import { useState } from 'react'
import { useAuth } from '../../../context/AuthContext'
import api from '../../../services/api'
import { serverMessage } from '../../../utils/serverMessage/serverMessage'
import { TextBox } from '../../Form/Form'
import { About, Title, Trouble } from '../../Lines/Lines'
import Sure from '../../Sure/Sure'
import { useTable } from '../../TableContext/TableContext'
import { usePapers } from '../../usePapers/usePapers'

// Erases your account for good, once you've typed your email
export default function DeletePaper() {
  const { user, logout } = useAuth()
  const { plan } = useTable().myPlan
  const { turnBack } = usePapers()
  const [email, setEmail] = useState('')
  const [trouble, setTrouble] = useState('')
  const pays = plan?.hasSubscription || plan?.paymentFailed

  const erase = async () => {
    if (email.trim().toLowerCase() !== user?.email.toLowerCase()) {
      return setTrouble(`Type ${user?.email} first, so we know you mean it.`)
    }
    try {
      // Can take a few seconds, because Stripe and the audio files come first
      await api.delete('/auth/me', { data: { email }, timeout: 30000 })
      await logout()
      window.location.replace('/') // Not with the router, because by now that's on its way to the login page
    } catch (error) {
      setTrouble(serverMessage(error))
    }
  }

  return (
    <>
      <Title>Delete account</Title>
      <About>{`This erases your shows, episodes and chats for good.${
        pays ? ' Pro ends right away, and the rest of the month is not paid back.' : ''
      }`}</About>
      <TextBox
        label={`Type ${user?.email}`}
        inputMode="email"
        autoComplete="off"
        autoCapitalize="none"
        value={email}
        onChange={(event) => setEmail(event.target.value)}
      />
      <Trouble>{trouble}</Trouble>
      <Sure question="Are you sure?" yes="Delete forever" onYes={erase} onNo={() => turnBack('/profile')} />
    </>
  )
}
