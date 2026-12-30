// Emails the owner of the site that episodes didn't go out.
export async function sendFailureEmail(resend, to, { count, people, reasons }) {
  if (!to) throw new Error('ALERT_EMAIL is not set')

  const episodes = `${count === 1 ? '1 episode' : `${count} episodes`} for ${people === 1 ? '1 person' : `${people} people`}`

  const { error } = await resend.emails.send({
    from: process.env.RESEND_FROM,
    to: [to],
    subject: `Patongko: ${episodes} didn't go out`,
    text: `${episodes} didn't go out, even after trying again.

Why:
${reasons.slice(0, 5).map(reason => `- ${reason.slice(0, 300)}`).join('\n')}

An episode that can't be made gets 3 tries, an hour apart. After that it's skipped until its next date.
If only the email failed, the episode is still on the listener's dashboard.

Where to look first:
- Google AI credit: https://aistudio.google.com/billing
- Emails: https://resend.com/emails
- The server's logs on Railway

You won't get another email about the same people for 24 hours, and never more than 5 a day.`
  })

  if (error) throw new Error(`Failure email failed: ${error.message}`)
}
