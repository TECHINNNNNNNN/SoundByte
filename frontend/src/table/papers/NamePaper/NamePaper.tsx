import { useState, type FormEvent } from 'react'
import { useAuth } from '../../../context/AuthContext'
import { Send, TextBox } from '../../Form/Form'
import { Title, Tools, Trouble } from '../../Lines/Lines'
import Tool from '../../Tool/Tool'
import { usePapers } from '../../usePapers/usePapers'

// Changes your name
export default function NamePaper() {
  const { user, changeName } = useAuth()
  const { turnBack } = usePapers()
  const [isBusy, setIsBusy] = useState(false)
  const [trouble, setTrouble] = useState('')
  const back = () => turnBack('/profile')

  const save = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const name = String(new FormData(event.currentTarget).get('name'))
    setIsBusy(true)
    const { success, error } = await changeName(name)
    if (success) return back()
    setTrouble(error || "That didn't work. Please try again.")
    setIsBusy(false)
  }

  return (
    <form onSubmit={save}>
      <Title>Change name</Title>
      <TextBox label="Your name" name="name" autoComplete="name" maxLength={50} defaultValue={user?.name ?? ''} />
      <Trouble>{trouble}</Trouble>
      <Send isBusy={isBusy}>Save</Send>
      <Tools>
        <Tool drawing="back" onClick={back}>
          Leave it
        </Tool>
      </Tools>
    </form>
  )
}
