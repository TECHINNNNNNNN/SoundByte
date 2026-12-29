import { useState } from 'react'
import { useLocation } from 'react-router-dom'
import api, { type AxiosError } from '../../../services/api'
import { Send } from '../../../table/Form/Form'
import { About, Title, Trouble } from '../../../table/Lines/Lines'

// What the unsubscribe link under every episode email opens. The link is enough, so you don't have to log in.
export default function UnsubscribePaper() {
  const token = useLocation().hash.slice(1) // After the #, so it never ends up in the logs of a server
  const [stopped, setStopped] = useState('') // The token of the show that was stopped
  const [isBusy, setIsBusy] = useState(false)
  const [trouble, setTrouble] = useState('')

  const stop = async () => {
    setTrouble('')
    setIsBusy(true)
    try {
      await api.post('/digests/unsubscribe', { token })
      setStopped(token)
    } catch (error) {
      setTrouble(
        (error as AxiosError).response?.status === 400
          ? "This link doesn't work. Try the one in your latest email, or log in and pause the show there."
          : "That didn't work. Please try again.",
      )
    }
    setIsBusy(false)
  }

  if (stopped && stopped === token) {
    return (
      <div role="status">
        <Title>It's stopped</Title>
        <About>You won't get any more episodes of this show. Changed your mind? Log in and start it again.</About>
      </div>
    )
  }

  return (
    <>
      <Title>Stop this show?</Title>
      <About>You won't get any more episodes or emails from it.</About>
      <Trouble>{trouble}</Trouble>
      <Send isBusy={isBusy} onClick={stop}>
        Stop it
      </Send>
    </>
  )
}
