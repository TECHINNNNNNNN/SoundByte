import { readFile } from 'node:fs/promises'

const THROWN_AWAY = new URL('./thrown-away.jpg', import.meta.url)
const AT_ONCE = 20

// Erases the files of episodes that someone threw away. Their emails are still in the inbox and show
// a picture from our storage, so a picture that says "Thrown away" takes its place.
export async function eraseEpisodes({ remove, upload }, episodes) {
  await remove(episodes.map(({ audioUrl }) => audioUrl))

  // Without a hook, the email had the standard photo
  const emailed = episodes.filter(({ delivered, hook }) => delivered && hook)
  try {
    const picture = await readFile(THROWN_AWAY)
    for (let i = 0; i < emailed.length; i += AT_ONCE) {
      await Promise.all(emailed.slice(i, i + AT_ONCE).map(({ audioUrl }) => upload(picture, audioUrl)))
    }
  } catch (error) {
    // What they wanted gone is gone, so only an old email looks worse
    console.error("Couldn't put up the thrown-away picture:", error.message)
  }
}
