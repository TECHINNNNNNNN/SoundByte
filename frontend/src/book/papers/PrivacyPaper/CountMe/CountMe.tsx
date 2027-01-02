import { Choice } from '../../../../table/Form/Form'
import { giveAnswer } from '../../../../visits/cookieAnswer/cookieAnswer'
import { useCookieAnswer } from '../../../../visits/useCookieAnswer/useCookieAnswer'

const ANSWERS = { yes: { name: 'Yes' }, no: { name: 'No' } }

// Whether Google may count you, and the place to change your mind. Until you've said yes, it's a no.
export default function CountMe() {
  return (
    <Choice label="Count me" name="count-me" options={ANSWERS} picked={useCookieAnswer() ?? 'no'} onPick={giveAnswer} />
  )
}
