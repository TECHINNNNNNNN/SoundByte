import { useState, type FormEvent, type ReactNode } from 'react'
import type { Digest, ShowChoices } from '../../../services/digest.service'
import { serverMessage } from '../../../utils/serverMessage/serverMessage'
import {
  FREQUENCIES,
  HOSTS,
  LANGUAGES,
  MOODS,
  type Frequency,
  type Hosts,
  type Language,
  type Mood,
} from '../../../utils/showStyles/showStyles'
import { startingLanguage } from '../../../utils/startingLanguage/startingLanguage'
import { Choice, Send, TextBox } from '../../Form/Form'
import { Trouble } from '../../Lines/Lines'

const MINUTES = { '2': { name: '2' }, '5': { name: '5' }, '10': { name: '10' } }

interface Props {
  /** The show to change. Without it, the form is for a new one. */
  show?: Digest
  button: string
  /** Gets the choices, and the whole form for whatever the paper added to it. */
  onSend: (choices: ShowChoices, form: FormData) => Promise<unknown>
  children?: ReactNode
}

// What a show is about and how it sounds, for a new show or one you're changing
export default function ShowForm({ show, button, onSend, children }: Props) {
  const [mood, setMood] = useState<Mood>(show?.mood ?? 'news')
  const [language, setLanguage] = useState<Language>(
    () => show?.language ?? startingLanguage(navigator.language, Intl.DateTimeFormat().resolvedOptions().timeZone),
  )
  const [hosts, setHosts] = useState<Hosts>(show?.hosts ?? 'classic')
  const [frequency, setFrequency] = useState<Frequency>(show?.frequency ?? 'weekly')
  const [minutes, setMinutes] = useState(String(show?.audioLength ?? 5) as keyof typeof MINUTES)
  const [isBusy, setIsBusy] = useState(false)
  const [trouble, setTrouble] = useState('')

  const send = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    setTrouble('')
    setIsBusy(true)

    try {
      await onSend(
        {
          title: String(form.get('title')).trim(),
          searchQuery: String(form.get('about')).trim(),
          frequency,
          audioLength: Number(minutes),
          language,
          mood,
          hosts: language === 'thai' ? hosts : 'classic', // The street hosts only speak Thai
        },
        form,
      )
    } catch (error) {
      console.error('Failed to save the show:', error)
      setTrouble(serverMessage(error))
      setIsBusy(false)
    }
  }

  return (
    <form onSubmit={send}>
      <TextBox
        label="What do you want to hear about?"
        name="about"
        maxLength={255}
        autoComplete="off"
        placeholder="Serie A results and stories"
        defaultValue={show?.searchQuery}
      />
      <TextBox
        label="Give it a name"
        name="title"
        maxLength={255}
        autoComplete="off"
        placeholder="Serie A this week"
        defaultValue={show?.title}
      />
      <Choice label="Style" name="mood" options={MOODS} picked={mood} onPick={setMood} hint={MOODS[mood].hint} />
      <Choice label="Language" name="language" options={LANGUAGES} picked={language} onPick={setLanguage} />
      {language === 'thai' && (
        <Choice label="Voices" name="hosts" options={HOSTS} picked={hosts} onPick={setHosts} hint={HOSTS[hosts].hint} />
      )}
      <Choice label="Every" name="frequency" options={FREQUENCIES} picked={frequency} onPick={setFrequency} />
      <Choice label="Minutes" name="minutes" options={MINUTES} picked={minutes} onPick={setMinutes} />
      {children}
      <Trouble>{trouble}</Trouble>
      <Send isBusy={isBusy}>{button}</Send>
    </form>
  )
}
