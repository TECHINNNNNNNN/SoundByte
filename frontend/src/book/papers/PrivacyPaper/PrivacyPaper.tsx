import Hand from '../../../table/Hand/Hand'
import pens from '../../../table/Hand/Hand.module.css'
import { About, Title } from '../../../table/Lines/Lines'
import { PRIVACY_WORDS } from './privacyWords/privacyWords'
import styles from './PrivacyPaper.module.css'

const HELLO = `hello@${import.meta.env.VITE_VERCEL_PROJECT_PRODUCTION_URL}`

function Part({ children }: { children: string }) {
  return (
    <h3 className={`${styles.part} ${pens.pen}`}>
      <Hand>{children}</Hand>
    </h3>
  )
}

function Elsewhere({ to, children }: { to: string; children: string }) {
  return (
    <a href={to} className={`${styles.link} ${pens.blue}`}>
      <Hand>{children}</Hand>
    </a>
  )
}

// What the shop knows about you, on a paper over the account book. Everybody can read it without an account.
export default function PrivacyPaper() {
  return (
    <div className={styles.paper}>
      <Title>What the shop knows about you</Title>
      <About>
        Patongko is me, Techin Chompooborisuth (Boom), in Bangkok. There are no ads and no trackers here, and I don't
        sell any of this.
      </About>

      {PRIVACY_WORDS.map(({ title, lines }) => (
        <section key={title}>
          <Part>{title}</Part>
          {lines.map((line) => (
            <About key={line}>{line}</About>
          ))}
        </section>
      ))}

      <section>
        <Part>Ask me</Part>
        <About>
          <Hand>Want a copy of everything, or something corrected? Write to</Hand>{' '}
          <Elsewhere to={`mailto:${HELLO}`}>{HELLO}</Elsewhere>
          <Hand>. If I'm no help, Thailand's data protection office, the PDPC, takes complaints.</Hand>
        </About>
        <About>Patongko is for people who are 18 or older.</About>
      </section>

      {/* the license asks for the names, the links and what was changed */}
      <section>
        <Part>The handwriting</Part>
        <About>
          <Hand>The letters in the account book and on the price board are a real person's. They're from the</Hand>{' '}
          <Elsewhere to="https://doi.org/10.25380/iastate.10062203.v2">CSAFE Handwriting Database</Elsewhere>{' '}
          <Hand>
            by Amy Crawford, Anyesha Ray, Alicia Carriquiry, James Kruse and Marc Peterson, Iowa State University,
          </Hand>{' '}
          <Elsewhere to="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</Elsewhere>
          <Hand>. I cut them out, made new words and changed the colours.</Hand>
        </About>
      </section>

      <About>Last changed on 31 December 2026.</About>
    </div>
  )
}
