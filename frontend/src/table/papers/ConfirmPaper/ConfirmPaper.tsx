import { useEffect, useRef, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { useAuth } from '../../../context/AuthContext'
import api from '../../../services/api'
import { serverMessage } from '../../../utils/serverMessage/serverMessage'
import { Send } from '../../Form/Form'
import { About, Fact, Title, Trouble } from '../../Lines/Lines'
import { useTable } from '../../TableContext/TableContext'
import { useConfirmLink } from '../../useConfirmLink/useConfirmLink'

// What the link in our "confirm your email" email opens. You're logged in, so it confirms right away.
export default function ConfirmPaper() {
  const { user, checkAuth } = useAuth()
  const { look } = useTable().myShows
  const { answer, sendLink } = useConfirmLink()
  const token = useLocation().hash.slice(1) // After the #, so it never ends up in the logs of a server
  const asked = useRef<string>(null)
  const [result, setResult] = useState<{ token: string; trouble?: string }>()

  useEffect(() => {
    if (asked.current === token) return // Once for each link
    asked.current = token

    api.post('/auth/confirm-email', { token }).then(
      () => {
        setResult({ token })
        checkAuth()
        look() // Their first episode may be on its way now
      },
      (error) => setResult({ token, trouble: serverMessage(error) }),
    )
  }, [token, checkAuth, look])

  if (result?.token !== token) return <Title>One moment</Title>

  if (!result.trouble) {
    return (
      <>
        <Title>Your email is confirmed</Title>
        <About>{`Your episodes will come to ${user?.email}.`}</About>
      </>
    )
  }

  return (
    <>
      <Title>That didn't work</Title>
      <Trouble>{result.trouble}</Trouble>
      <Fact>{`You're logged in as ${user?.email}.`}</Fact>
      {user?.emailVerified === false && (
        <div role="status">
          {answer ? (
            <Fact>{answer}</Fact>
          ) : (
            <Send isBusy={false} onClick={sendLink}>
              Send a new link
            </Send>
          )}
        </div>
      )}
    </>
  )
}
