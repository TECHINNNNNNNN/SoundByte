import { useState, type FormEvent } from 'react'
import { useLocation } from 'react-router-dom'
import api, { type AxiosError } from '../../../services/api'
import { Send, TextBox } from '../../../table/Form/Form'
import Hand from '../../../table/Hand/Hand'
import pens from '../../../table/Hand/Hand.module.css'
import { About, Title, Trouble } from '../../../table/Lines/Lines'
import { LOG_IN } from '../../../table/pickedUp/pickedUp'
import { usePapers } from '../../../table/usePapers/usePapers'
import { serverMessage } from '../../../utils/serverMessage/serverMessage'
import styles from './ResetPaper.module.css'

// What the link in our "reset your password" email opens
export default function ResetPaper() {
  const { pickUp, turnBack } = usePapers()
  const token = useLocation().hash.slice(1) // After the #, so it never ends up in the logs of a server
  const [oldToken, setOldToken] = useState('')
  const [isChanged, setIsChanged] = useState(false)
  const [isShown, setIsShown] = useState(false)
  const [isBusy, setIsBusy] = useState(false)
  const [trouble, setTrouble] = useState('')

  const change = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const password = String(new FormData(event.currentTarget).get('password'))
    setTrouble('')
    setIsBusy(true)
    try {
      await api.post('/auth/reset-password', { token, password })
      setIsChanged(true)
    } catch (error) {
      if ((error as AxiosError).response?.status === 400) setOldToken(token)
      else setTrouble(serverMessage(error))
    }
    setIsBusy(false)
  }

  if (isChanged) {
    return (
      <div role="status">
        <Title>Your password is changed</Title>
        <About>Log in with the new one.</About>
        <Send isBusy={false} onClick={() => turnBack(LOG_IN)}>
          Log in
        </Send>
      </div>
    )
  }

  if (!token || token === oldToken) {
    return (
      <div role="alert">
        <Title>This link is too old</Title>
        <About>It works once, for an hour.</About>
        <Send isBusy={false} onClick={() => pickUp('/forgot-password')}>
          Get a new link
        </Send>
      </div>
    )
  }

  return (
    <form onSubmit={change}>
      <Title>Choose a new password</Title>
      <About>You'll be logged out on all your devices.</About>
      <TextBox
        label="New password"
        name="password"
        type={isShown ? 'text' : 'password'}
        autoComplete="new-password"
        autoCapitalize="none"
        spellCheck={false}
        minLength={8}
        placeholder="At least 8 characters"
      />
      <button
        type="button"
        className={`${styles.show} ${pens.blue} ${pens.pen}`}
        onClick={() => setIsShown(!isShown)}
      >
        <span className={pens.underlined}>
          <Hand>{isShown ? 'Hide it' : 'Show it'}</Hand>
        </span>
      </button>
      <Trouble>{trouble}</Trouble>
      <Send isBusy={isBusy}>Change password</Send>
    </form>
  )
}
