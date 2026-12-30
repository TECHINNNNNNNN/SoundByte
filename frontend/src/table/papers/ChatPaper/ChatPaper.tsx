import { useEffect, useState, type FormEvent } from 'react'
import { useParams } from 'react-router-dom'
import { serverMessage } from '../../../utils/serverMessage/serverMessage'
import { Send, TextBox } from '../../Form/Form'
import Hand from '../../Hand/Hand'
import pens from '../../Hand/Hand.module.css'
import { Fact, Title, Tools, Trouble } from '../../Lines/Lines'
import Sure from '../../Sure/Sure'
import { useTable } from '../../TableContext/TableContext'
import Tool from '../../Tool/Tool'
import { usePapers } from '../../usePapers/usePapers'
import type { Coming } from '../../useTalk/followAnswer/followAnswer'
import { talkName } from '../AskPaper/talkName/talkName'
import sheet from '../wholeSheet.module.css'
import styles from './ChatPaper.module.css'
import Corrected from './DraftShow/Corrected/Corrected'
import DraftShow from './DraftShow/DraftShow'
import { namedAfter } from './namedAfter/namedAfter'
import { onPaper } from './onPaper/onPaper'
import { readTalk } from './readTalk/readTalk'
import Said from './Said/Said'

const PODCAST = 'Make it a podcast'

// What it's doing while there are no new words to read
function doing({ content, draft, isMakingPodcast, isCutOff }: Coming) {
  if (isCutOff) return 'The connection dropped. Getting the rest'
  if (isMakingPodcast) return 'Making the podcast. This can take a minute'
  return content || draft ? '' : 'One moment'
}

// One chat: what you asked and what it found
export default function ChatPaper() {
  const { conversationId: id = '' } = useParams()
  const { myShows, myTalk, player } = useTable()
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
      <div className={sheet.sheet}>
        <Title>{wentWrong || (named ? talkName(named) : 'One moment')}</Title>
      </div>
    )
  }

  const coming = myTalk.coming[id]
  const nowDoing = coming && doing(coming)
  const { said, draft, before } = readTalk(talk.messages, coming)
  // The first question is the title, so it isn't said again
  const question = namedAfter(talk)
  if (question && said[0]?.id === question.id) said.shift()
  const paper = draft && onPaper(draft, before, myShows.shows ?? [])
  const isGone = paper === null && myShows.shows
  const name = paper?.now.title && <Corrected was={paper.was?.title} now={paper.now.title} />
  // With nothing else on it, the paper is the show's own
  const isAllShow = name && said.length === 0
  // If a podcast didn't work, they can press for it again
  const latest = talk.messages.filter(({ role, content }) => role !== 'user' || content !== PODCAST).at(-1)
  const canMakeClip = latest?.role === 'assistant' && !latest.audioUrl && !latest.metadata?.draft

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
    <div className={sheet.sheet}>
      <Title>{isAllShow ? name : (question?.text ?? talkName(talk))}</Title>
      {/* In one list, so an answer stays the same thing on the paper when it's finished */}
      {said.map((message) => (
        <Said key={message.id} message={message} talkId={id} isComing={message.id === coming?.id} />
      ))}
      {paper && !isAllShow && <h3 className={`${styles.show} ${pens.pen}`}>{name}</h3>}
      {paper && <DraftShow {...paper} isWhole={!coming} />}
      {isGone && <Fact>This show isn't on your table anymore.</Fact>}
      <div role="status">
        {nowDoing && (
          <div className="animate-appear motion-reduce:animate-none">
            <Fact>{nowDoing}</Fact>
          </div>
        )}
      </div>
      <Trouble>{wentWrong}</Trouble>

      {!coming && (
        <div className={`${sheet.bottom} animate-appear motion-reduce:animate-none`}>
          <form onSubmit={say}>
            <TextBox
              label={paper ? 'What should be different?' : 'Ask more about it'}
              hideLabel
              name="text"
              maxLength={1000}
              autoComplete="off"
              placeholder={paper ? 'Make it shorter' : 'Ask more about it'}
            />
            {/* A paper has one red thing to press, and with a show on it that's ordering it */}
            {paper ? (
              <button type="submit" className={`${styles.change} ${pens.blue} ${pens.pen} ${pens.underlined}`}>
                <Hand>Change it</Hand>
              </button>
            ) : (
              <Send isBusy={false}>Ask</Send>
            )}
          </form>

          {isThrowing ? (
            <Sure question="Throw this chat away for good?" onYes={throwAway} onNo={() => setIsThrowing(false)} />
          ) : (
            <Tools>
              {canMakeClip && (
                <Tool drawing="headphones" onClick={() => myTalk.say(id, PODCAST, { wantsPodcast: true })}>
                  {PODCAST}
                </Tool>
              )}
              <Tool drawing="back" onClick={() => turnBack('/playground')}>
                Ask something else
              </Tool>
              <Tool drawing="bin" onClick={() => setIsThrowing(true)}>
                {paper ? 'Throw the chat away' : 'Throw away'}
              </Tool>
            </Tools>
          )}
        </div>
      )}
    </div>
  )
}
