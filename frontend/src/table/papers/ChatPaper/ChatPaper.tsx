import { useEffect, useState, type FormEvent } from 'react'
import { useParams } from 'react-router-dom'
import { serverMessage } from '../../../utils/serverMessage/serverMessage'
import { Send, TextBox } from '../../Form/Form'
import { Fact, Title, Tools, Trouble } from '../../Lines/Lines'
import Sure from '../../Sure/Sure'
import { useTable } from '../../TableContext/TableContext'
import Tool from '../../Tool/Tool'
import { usePapers } from '../../usePapers/usePapers'
import { talkName } from '../AskPaper/talkName/talkName'
import styles from '../wholeSheet.module.css'
import Said from './Said/Said'

const YES_A_CLIP = 'Yes, please make the audio.' // The answer it waits for after it offered one

// One chat: what you asked and what it found
export default function ChatPaper() {
  const { conversationId: id = '' } = useParams()
  const { myTalk, player } = useTable()
  const { turnBack } = usePapers()
  const [isThrowing, setIsThrowing] = useState(false)
  const [trouble, setTrouble] = useState('')

  const talk = myTalk.talk?.id === id ? myTalk.talk : null
  const isMissing = !talk
  const { open } = myTalk
  useEffect(() => {
    if (isMissing) open(id)
  }, [isMissing, open, id])

  const wentWrong = trouble || (myTalk.trouble?.talkId === id ? myTalk.trouble.reason : '')
  if (!talk) {
    const named = myTalk.earlier.find((one) => one.id === id)
    return (
      <div className={styles.sheet}>
        <Title>{wentWrong || (named ? talkName(named) : 'One moment')}</Title>
      </div>
    )
  }

  const isAnswering = myTalk.answering.includes(id)
  const latest = talk.messages.at(-1)
  const canMakeClip = latest?.role === 'assistant' && !latest.audioUrl

  const say = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const text = String(new FormData(event.currentTarget).get('text')).trim()
    if (!text) return
    event.currentTarget.reset()
    myTalk.say(id, text)
  }

  const throwAway = async () => {
    try {
      await myTalk.throwAway(id)
      if (player.playing?.from === id) player.stop()
      turnBack('/playground')
    } catch (error) {
      setTrouble(serverMessage(error))
      setIsThrowing(false)
    }
  }

  return (
    <div className={styles.sheet}>
      <Title>{talkName(talk)}</Title>
      {talk.messages.map((message, i) => (
        <Said
          key={message.id}
          message={message}
          // The first question is already the title
          isTitle={i === 0 && message.content.trim() === talk.title}
        />
      ))}
      <div role="status">
        {isAnswering && (
          <div className="animate-appear motion-reduce:animate-none">
            <Fact>Looking it up. This can take a minute</Fact>
          </div>
        )}
      </div>
      <Trouble>{wentWrong}</Trouble>

      {!isAnswering && (
        <div className={`${styles.bottom} animate-appear motion-reduce:animate-none`}>
          <form onSubmit={say}>
            <TextBox
              label="Ask more about it"
              hideLabel
              name="text"
              maxLength={1000}
              autoComplete="off"
              placeholder="Ask more about it"
            />
            <Send isBusy={false}>Ask</Send>
          </form>

          {isThrowing ? (
            <Sure question="Throw this chat away for good?" onYes={throwAway} onNo={() => setIsThrowing(false)} />
          ) : (
            <Tools>
              {canMakeClip && (
                <Tool drawing="headphones" onClick={() => myTalk.say(id, YES_A_CLIP)}>
                  Make it a podcast
                </Tool>
              )}
              <Tool drawing="back" onClick={() => turnBack('/playground')}>
                Ask something else
              </Tool>
              <Tool drawing="bin" onClick={() => setIsThrowing(true)}>
                Throw away
              </Tool>
            </Tools>
          )}
        </div>
      )}
    </div>
  )
}
