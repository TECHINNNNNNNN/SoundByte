// Emails the owner of the site that episodes keep failing.
export async function sendFailureEmail(resend, to, { count, reasons }) {
  if (!to) throw new Error('ALERT_EMAIL is not set')

  const { error } = await resend.emails.send({
    from: process.env.RESEND_FROM,
    to: [to],
    subject: `SoundByte: ${count} ${count === 1 ? 'episode keeps' : 'episodes keep'} failing`,
    text: `${count === 1 ? 'An episode' : `${count} episodes`} failed again, an hour or more after the first try.

Why:
${reasons.slice(0, 5).map(reason => `- ${reason.slice(0, 300)}`).join('\n')}

Every episode gets 3 tries, an hour apart. After that it's skipped until its next date.

Where to look first:
- Google AI credit: https://aistudio.google.com/billing
- The server's logs on Railway

You won't get another email like this for 24 hours.`
  })

  if (error) throw new Error(`Failure email failed: ${error.message}`)
}
