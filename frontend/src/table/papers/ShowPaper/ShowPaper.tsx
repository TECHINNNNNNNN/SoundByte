import { useEffect, useState } from 'react'
import { useAuth } from '../../../context/AuthContext'
import digestService from '../../../services/digest.service'
import { serverMessage } from '../../../utils/serverMessage/serverMessage'
import { FREQUENCIES, styleName } from '../../../utils/showStyles/showStyles'
import { trackOf } from '../../episodes/episodes'
import { howFar } from '../../howFar/howFar'
import { About, Fact, Title, Tools, Trouble } from '../../Lines/Lines'
import { nextEpisode } from '../../nextEpisode/nextEpisode'
import PlayRow from '../../PlayRow/PlayRow'
import Sure from '../../Sure/Sure'
import { useTable } from '../../TableContext/TableContext'
import Tool from '../../Tool/Tool'
import { usePapers } from '../../usePapers/usePapers'
import { useShow } from '../../useShow/useShow'
import { day } from '../../when/when'
import NoShow from '../NoShow/NoShow'

// One show: what it is, its newest episode, and what you can do with it
export default function ShowPaper() {
  const { user } = useAuth()
  const { myShows, player } = useTable()
  const { putBack } = usePapers()
  const show = useShow()
  const [trouble, setTrouble] = useState('')
  const [isThrowing, setIsThrowing] = useState(false)

  // The slip under the telephone sent them here to read what went wrong
  const { failed, forgetFailed } = myShows
  useEffect(() => {
    if (!failed || failed.showId !== show?.id) return
    setTrouble(failed.reason)
    forgetFailed()
  }, [failed, forgetFailed, show?.id])

  if (!show) return <NoShow />

  const attempt = async (work: () => Promise<unknown>) => {
    setTrouble('')
    try {
      await work()
      return true
    } catch (error) {
      console.error('Failed to change the show:', error)
      setTrouble(serverMessage(error))
      return false
    }
  }

  const switchOnOrOff = async () => {
    await attempt(() => digestService.updateDigest(show.id, { isActive: !show.isActive }))
    myShows.look()
  }

  const throwAway = async () => {
    if (!(await attempt(() => digestService.deleteDigest(show.id)))) return setIsThrowing(false)
    if (player.playing?.from === show.id) player.stop()
    await myShows.look() // So its bill is gone when the paper is
    putBack()
  }

  const makeOne = () => {
    setTrouble('')
    myShows.makeOne(show.id)
  }

  const newest = show.deliveries?.[0]
  const count = show._count?.deliveries ?? 0

  return (
    <>
      <Title>{show.title}</Title>
      <About>{show.searchQuery}</About>
      <Fact>{`${styleName(show)}${show.hosts === 'street' ? ', street voices' : ''}`}</Fact>
      <Fact>{`Every ${FREQUENCIES[show.frequency].name}, ${show.audioLength} minutes`}</Fact>
      <Fact>{show.progress ? howFar(show.progress) : nextEpisode(show, user?.emailVerified !== false)}</Fact>
      <Fact>{count === 0 ? 'No episodes yet' : `${count} ${count === 1 ? 'episode' : 'episodes'} so far`}</Fact>
      <Trouble>{trouble}</Trouble>

      {newest && (
        <PlayRow track={trackOf(show, newest)} note={day(new Date(newest.createdAt))}>
          Listen to the newest
        </PlayRow>
      )}

      {isThrowing ? (
        <Sure
          question="Throw this show and its episodes away?"
          onYes={throwAway}
          onNo={() => setIsThrowing(false)}
        />
      ) : (
        <Tools>
          {newest && (
            <Tool drawing="list" to={`/digest/${show.id}/episodes`}>
              All episodes
            </Tool>
          )}
          <Tool drawing="plus" onClick={makeOne} disabled={Boolean(show.progress)}>
            Make one now
          </Tool>
          <Tool drawing="pencil" to={`/digest/${show.id}/change`}>
            Change
          </Tool>
          <Tool drawing={show.isActive ? 'pause' : 'start'} onClick={switchOnOrOff}>
            {show.isActive ? 'Pause the show' : 'Start it again'}
          </Tool>
          <Tool drawing="bin" onClick={() => setIsThrowing(true)}>
            Throw away
          </Tool>
        </Tools>
      )}
    </>
  )
}
