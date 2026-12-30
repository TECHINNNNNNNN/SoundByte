import { useEffect, useState, type FormEvent } from 'react'
import { serverMessage } from '../../../utils/serverMessage/serverMessage'
import { Send, TextBox } from '../../Form/Form'
import Hand from '../../Hand/Hand'
import pens from '../../Hand/Hand.module.css'
import { About, Fact, Title, Tools, Trouble } from '../../Lines/Lines'
import PaperLink from '../../PaperLink/PaperLink'
import { useTable } from '../../TableContext/TableContext'
import Tool from '../../Tool/Tool'
import { usePages } from '../../usePages/usePages'
import { usePapers } from '../../usePapers/usePapers'
import sheet from '../wholeSheet.module.css'
import styles from './AskPaper.module.css'
import { talkName } from './talkName/talkName'

const PER_PAGE = 3

// Ask something about the news, or go on with an earlier chat
export default function AskPaper() {
  const { myTalk } = useTable()
  const { pickUp } = usePapers()
  const { earlier, lookBack } = myTalk
  const { page, last, shown, turn } = usePages(earlier, PER_PAGE)
  const [isBusy, setIsBusy] = useState(false)
  const [trouble, setTrouble] = useState('')

  useEffect(() => {
    lookBack().catch((error) => setTrouble(serverMessage(error)))
  }, [lookBack])

  const ask = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const question = String(new FormData(event.currentTarget).get('question')).trim()
    if (!question) return
    setIsBusy(true)
    try {
      pickUp(`/playground/chat/${await myTalk.ask(question)}`)
    } catch (error) {
      setTrouble(serverMessage(error))
      setIsBusy(false)
    }
  }

  return (
    <div className={sheet.sheet}>
      <Title>Ask me anything</Title>
      <About>Ask about the news, or tell me what show you want and I'll write it down.</About>
      <form onSubmit={ask}>
        <TextBox
          label="Your question"
          hideLabel
          name="question"
          maxLength={1000}
          autoComplete="off"
          placeholder="Serie A gossip, every Monday at 7"
        />
        <Trouble>{trouble}</Trouble>
        <Send isBusy={isBusy}>Ask</Send>
      </form>

      {earlier.length > 0 && (
        <div className={`${styles.earlier} animate-appear motion-reduce:animate-none`}>
          <Fact>We talked about</Fact>
          <ul>
            {shown.map((talk) => (
              <li key={talk.id} className="animate-appear motion-reduce:animate-none">
                <PaperLink
                  to={`/playground/chat/${talk.id}`}
                  className={`${styles.talk} ${pens.blue} ${pens.pen} ${pens.underlined}`}
                >
                  <Hand lines={1}>{talkName(talk)}</Hand>
                </PaperLink>
              </li>
            ))}
          </ul>
        </div>
      )}
      {last > 0 && (
        <div className={sheet.bottom}>
          <Tools>
            {page < last && (
              <Tool drawing="older" onClick={() => turn(1)}>
                Older
              </Tool>
            )}
            {page > 0 && (
              <Tool drawing="newer" onClick={() => turn(-1)}>
                Newer
              </Tool>
            )}
          </Tools>
        </div>
      )}
    </div>
  )
}
