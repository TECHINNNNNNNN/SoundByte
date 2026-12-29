import digestService, { type ShowChoices } from '../../../services/digest.service'
import { Title, Tools } from '../../Lines/Lines'
import { useTable } from '../../TableContext/TableContext'
import Tool from '../../Tool/Tool'
import { usePapers } from '../../usePapers/usePapers'
import { useShow } from '../../useShow/useShow'
import NoShow from '../NoShow/NoShow'
import ShowForm from '../ShowForm/ShowForm'

// The paper for changing a show you already have
export default function ChangePaper() {
  const { myShows } = useTable()
  const { turnBack } = usePapers()
  const show = useShow()
  if (!show) return <NoShow />

  const back = () => turnBack(`/digest/${show.id}`)

  const change = async (choices: ShowChoices) => {
    await digestService.updateDigest(show.id, choices)
    await myShows.look()
    back()
  }

  return (
    <>
      <Title>Change this show</Title>
      <ShowForm show={show} button="Save the changes" onSend={change} />
      <Tools>
        <Tool drawing="back" onClick={back}>
          Back to the show
        </Tool>
      </Tools>
    </>
  )
}
