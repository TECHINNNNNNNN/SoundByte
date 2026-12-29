import { useState } from 'react'
import { useAuth } from '../../context/AuthContext'
import api from '../../services/api'
import { serverMessage } from '../../utils/serverMessage/serverMessage'
import { useTable } from '../TableContext/TableContext'

const SENDING = 'One moment'
const SENT = 'Sent. Look in your inbox, and in spam'

// Emails someone a new link to confirm their address. `answer` says what came of it.
export function useConfirmLink() {
  const { checkAuth } = useAuth()
  const { look } = useTable().myShows
  const [answer, setAnswer] = useState('')

  const sendLink = async () => {
    setAnswer(SENDING)
    try {
      const { data } = await api.post<{ alreadyConfirmed?: boolean }>('/auth/send-confirm-email')
      // They confirmed in another tab, so this one is out of date
      if (data.alreadyConfirmed) await Promise.all([checkAuth(), look()])
      setAnswer(SENT)
    } catch (error) {
      console.error('Failed to send the link:', error)
      setAnswer(serverMessage(error))
    }
  }

  return { answer, sendLink }
}
