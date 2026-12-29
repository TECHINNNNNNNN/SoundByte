import { useState, type FormEvent } from 'react'
import api from '../../../services/api'
import { Send, TextBox } from '../../../table/Form/Form'
import { About, Title, Trouble } from '../../../table/Lines/Lines'
import { serverMessage } from '../../../utils/serverMessage/serverMessage'

// Emails you a link to choose a new password
export default function ForgotPaper() {
  const [sentTo, setSentTo] = useState('')
  const [isBusy, setIsBusy] = useState(false)
  const [trouble, setTrouble] = useState('')

  const send = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const email = String(new FormData(event.currentTarget).get('email'))
    setTrouble('')
    setIsBusy(true)
    try {
      await api.post('/auth/forgot-password', { email })
      setSentTo(email)
    } catch (error) {
      setTrouble(serverMessage(error))
    }
    setIsBusy(false)
  }

  if (sentTo) {
    return (
      <div role="status">
        <Title>Look in your inbox</Title>
        {/* It doesn't say if there is an account, because anyone can type any email here */}
        <About>{`If ${sentTo} has an account, a link is on its way. It works once, for an hour.`}</About>
        <About>Can't find it? Look in spam.</About>
      </div>
    )
  }

  return (
    <form onSubmit={send}>
      <Title>Forgot your password?</Title>
      <About>We'll email you a link to choose a new one.</About>
      <TextBox label="Your email" name="email" type="email" autoComplete="email" />
      <Trouble>{trouble}</Trouble>
      <Send isBusy={isBusy}>Send the link</Send>
    </form>
  )
}
