import { useCallback, useEffect, useState } from 'react'
import digestService, { type DigestDelivery } from '../../../services/digest.service'
import { serverMessage } from '../../../utils/serverMessage/serverMessage'
import { Fact, Title, Tools, Trouble } from '../../Lines/Lines'
import Tool from '../../Tool/Tool'
import { usePapers } from '../../usePapers/usePapers'
import { useShow } from '../../useShow/useShow'
import { useTable } from '../../TableContext/TableContext'
import NoShow from '../NoShow/NoShow'
import EpisodeList from './EpisodeList/EpisodeList'
import EpisodeSpace from './EpisodeSpace/EpisodeSpace'

// Every episode of one show
export default function EpisodesPaper() {
  const { myShows, player } = useTable()
  const { turnBack } = usePapers()
  const show = useShow()
  const [episodes, setEpisodes] = useState<DigestDelivery[] | null>(null)
  const [trouble, setTrouble] = useState('')
  const id = show?.id
  const newest = show?.deliveries?.[0]?.id

  const look = useCallback(async () => {
    if (!id) return
    try {
      const { deliveries } = await digestService.getDigest(id)
      setEpisodes(deliveries ?? [])
      setTrouble('')
    } catch (error) {
      setTrouble(serverMessage(error))
    }
  }, [id])

  // Also when a new one comes in while this paper is open
  useEffect(() => {
    look()
  }, [look, newest])

  if (!show) return <NoShow />

  const throwAway = async (episodeId: string) => {
    try {
      await digestService.deleteAudio(episodeId)
      player.forget(episodeId)
      setTrouble('')
      setEpisodes((all) => all && all.filter((episode) => episode.id !== episodeId))
      myShows.look()
    } catch (error) {
      setTrouble(serverMessage(error))
    }
  }

  const back = () => turnBack(`/digest/${show.id}`)

  return (
    <>
      <Title>{show.title}</Title>
      <Trouble>{trouble}</Trouble>
      {episodes?.length ? (
        <EpisodeList show={show} episodes={episodes} throwAway={throwAway} back={back} />
      ) : (
        <>
          <Fact>{episodes ? 'No episodes left' : trouble ? '' : 'One moment'}</Fact>
          {!episodes && !trouble && <EpisodeSpace count={show._count?.deliveries ?? 0} />}
          <Tools>
            {!episodes && trouble && (
              <Tool drawing="list" onClick={look}>
                Try again
              </Tool>
            )}
            <Tool drawing="back" onClick={back}>
              Back to the show
            </Tool>
          </Tools>
        </>
      )}
    </>
  )
}
