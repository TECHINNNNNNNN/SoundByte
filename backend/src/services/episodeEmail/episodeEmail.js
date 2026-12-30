import { emailPage } from '../../utils/emailPage/emailPage.js'
import { previewText } from '../../utils/previewText/previewText.js'
import { unsubscribeLink } from '../../utils/unsubscribeLink/unsubscribeLink.js'

const TABLE = '#a58e7c'

// The email about a new episode: the owner's table with the bill, and the order book below it.
// `text` is the same without pictures, which spam filters and some mail programs read.
// Listening goes straight to the audio, because by the next episode most people aren't
// logged in anymore.
export function episodeEmail({ digest, delivery, picture }) {
  const site = process.env.CLIENT_URL
  const subject = `${digest.title}: ${delivery.hook ?? 'your new episode is here'}`
  const firstWords = previewText(delivery.transcript)
  const table = `${site}/dashboard`
  const stop = unsubscribeLink(digest.id)

  return {
    subject,
    html: emailPage({
      title: digest.title,
      background: TABLE,
      pictures: [
        {
          src: picture ?? `${site}/email/new-episode.jpg`,
          alt: `Listen to ${digest.title}. ${firstWords}`.trim(),
          link: delivery.audioUrl
        },
        { src: `${site}/email/your-table.jpg`, alt: 'Your table', link: table },
        { src: `${site}/email/stop-this-show.jpg`, alt: 'Stop this show', link: stop }
      ]
    }),
    text: [
      subject,
      firstWords,
      `Listen: ${delivery.audioUrl}`,
      `Your table: ${table}\nStop this show: ${stop}`
    ].filter(Boolean).join('\n\n')
  }
}
