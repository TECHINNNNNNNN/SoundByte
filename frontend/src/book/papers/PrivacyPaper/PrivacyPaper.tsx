import Hand from '../../../table/Hand/Hand'
import pens from '../../../table/Hand/Hand.module.css'
import { About, Title } from '../../../table/Lines/Lines'
import CountMe from './CountMe/CountMe'
import words from './privacyWords/privacyWords.json'
import { splitLinks } from './splitLinks/splitLinks'
import styles from './PrivacyPaper.module.css'

const SITE = import.meta.env.VITE_VERCEL_PROJECT_PRODUCTION_URL

function Line({ children }: { children: string }) {
  return (
    <About>
      {splitLinks(children.replaceAll('{site}', SITE)).map(({ text, link }) =>
        link ? (
          <a key={text} href={link} className={`${styles.link} ${pens.blue}`}>
            <Hand>{text}</Hand>
          </a>
        ) : (
          <Hand key={text}>{text}</Hand>
        ),
      )}
    </About>
  )
}

// What the shop knows about you, on a paper over the account book. Everybody can read it without an account.
// Every line is a promise, so when we start to keep, send or forget something else, the words have to change too.
// The iPhone app has the same words. The license of the handwriting asks for the names, the links and what was changed.
export default function PrivacyPaper() {
  return (
    <div className={styles.paper}>
      <Title>{words.title}</Title>
      <About>{words.about}</About>

      {words.parts.map(({ title, lines, canChange }) => (
        <section key={title}>
          <h3 className={`${styles.part} ${pens.pen}`}>
            <Hand>{title}</Hand>
          </h3>
          {lines.map((line) => (
            <Line key={line}>{line}</Line>
          ))}
          {canChange && <CountMe />}
        </section>
      ))}

      <About>{words.changed}</About>
    </div>
  )
}
