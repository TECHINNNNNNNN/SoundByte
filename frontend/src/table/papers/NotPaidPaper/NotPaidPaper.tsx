import { About, Title, Tools } from '../../Lines/Lines'
import Tool from '../../Tool/Tool'

// Where the payment page sends you when you leave it without paying
export default function NotPaidPaper() {
  return (
    <>
      <Title>Nothing was charged</Title>
      <About>You left the payment page, so your plan stays the same.</About>
      <Tools>
        <Tool drawing="card" to="/profile">
          Your plan
        </Tool>
      </Tools>
    </>
  )
}
