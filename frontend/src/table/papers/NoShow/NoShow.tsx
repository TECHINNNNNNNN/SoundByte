import { About, Title, Tools } from '../../Lines/Lines'
import { useTable } from '../../TableContext/TableContext'
import Tool from '../../Tool/Tool'

// What a paper says when it doesn't have its show: it's still coming, it didn't come, or there's no such show
export default function NoShow() {
  const { shows, cantLoad, look } = useTable().myShows

  if (cantLoad) {
    return (
      <>
        <Title>We couldn't get your shows</Title>
        <Tools>
          <Tool drawing="back" onClick={look}>
            Try again
          </Tool>
        </Tools>
      </>
    )
  }
  if (!shows) return <Title>One moment</Title>
  return (
    <>
      <Title>This show isn't here anymore</Title>
      <About>It was thrown away, or it belongs to another account.</About>
    </>
  )
}
