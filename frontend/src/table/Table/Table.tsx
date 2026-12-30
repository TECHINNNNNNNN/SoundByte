import { useEffect, useRef, type CSSProperties, type MouseEvent } from 'react'
import { preload } from 'react-dom'
import { useLocation } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import Bills from '../Bills/Bills'
import EmptyTable from '../EmptyTable/EmptyTable'
import { newestOf } from '../episodes/episodes'
import InHand from '../InHand/InHand'
import { useSheets } from '../InHand/useSheets/useSheets'
import OrderBook from '../OrderBook/OrderBook'
import paperPicture from '../Paper/paper.webp'
import Pens from '../Pens/Pens'
import { isBare } from '../pickedUp/pickedUp'
import { PHOTOS } from '../places/places'
import { SceneContext } from '../SceneContext/SceneContext'
import Slip from '../Slip/Slip'
import { TableContext } from '../TableContext/TableContext'
import Teapot from '../Teapot/Teapot'
import Telephone from '../Telephone/Telephone'
import { useFit } from '../useFit/useFit'
import measured from '../useFit/window.module.css'
import { usePlan } from '../usePlan/usePlan'
import { usePlayer } from '../usePlayer/usePlayer'
import { useReady } from '../useReady/useReady'
import { useShows } from '../useShows/useShows'
import { useTalk } from '../useTalk/useTalk'
import { whereItLies } from '../whereItLies/whereItLies'
import tablePhotoTall from './table-tall.webp'
import tablePhoto from './table.webp'
import wallTall from './wall-tall.webp'
import styles from './Table.module.css'

// A marble table in an old Thai-Chinese coffee shop, with your shows on its bills. The telephone plays the newest
// episode, the order book takes a new show, and the teapot answers questions. Whatever you press comes up
// as a paper with its own address, so the table itself stays under all of these pages.
//
// Only one thing moves here: a paper that you pick up comes from its place on the table. Everything else fades.
export default function Table() {
  const { pathname } = useLocation()
  const { isAuthenticated: isLoggedIn } = useAuth()
  const pageRef = useRef<HTMLElement>(null)
  const windowRef = useRef<HTMLDivElement>(null)
  const tableRef = useRef<HTMLDivElement>(null)
  const thingsRef = useRef<HTMLDivElement>(null)
  const scene = useFit(windowRef)
  const myShows = useShows(isLoggedIn)
  const myPlan = usePlan(isLoggedIn)
  const myTalk = useTalk(isLoggedIn)
  const player = usePlayer()
  const { shows, cantLoad } = myShows
  // For someone new, the order book also says what's free
  const isNew = shows?.length === 0
  const hasPlan = myPlan.plan !== null || myPlan.cantLoad
  const hasShows = cantLoad || (isNew ? hasPlan : shows !== null)
  const { isOpen, canWrite, isLaid } = useReady(pageRef, thingsRef, { isLoggedIn, hasShows })
  preload(paperPicture, { as: 'image' })

  const isUp = !isBare(pathname)
  const sheets = useSheets()

  // The keyboard goes back to what you pressed
  const pressed = useRef<HTMLElement>(null)
  const remember = ({ target }: MouseEvent) => {
    pressed.current = (target as Element).closest<HTMLElement>('a, button')
  }
  useEffect(() => {
    if (!isUp) pressed.current?.focus({ preventScroll: true })
  }, [isUp])

  const { name, scale, left, top, height } = scene
  const { w, h } = PHOTOS[name]
  const size = { left, top, width: w * scale, height: h * scale }
  const photo = name === 'tall' ? tablePhotoTall : tablePhoto

  return (
    <TableContext value={{ myShows, myPlan, myTalk, player }}>
      <SceneContext value={scene}>
        <main
          ref={pageRef}
          className={`${styles.page} ${isOpen ? styles.open : ''}`}
          style={{ height, '--unit': `${scale}px` } as CSSProperties}
        >
          <div ref={windowRef} className={measured.window} />
          <Pens />
          <div
            ref={tableRef}
            className={`${styles.table} ${left > 0 ? styles.narrow : ''}`}
            style={size}
            onClickCapture={remember}
          >
            <h1 className="sr-only">Your shows</h1>
            {top > 0 && name === 'wide' && <img className={`${styles.photo} ${styles.sameWall}`} src={photo} alt="" />}
            <img
              className={styles.photo}
              src={photo}
              alt="A marble table in an old coffee shop, with an old telephone, a teapot and an order book"
              fetchPriority="high"
            />
            {top > 0 && name === 'tall' && <img className={styles.moreWall} src={wallTall} alt="" />}
            <div ref={thingsRef} inert={!isLaid}>
              {canWrite && (
                <>
                  <Slip />
                  <Telephone newest={shows ? newestOf(shows) : undefined} canRing={isLaid} />
                  <Teapot />
                  <Bills shows={shows ?? []} />
                  <OrderBook count={shows?.length} />
                </>
              )}
            </div>
            <EmptyTable photo={photo} isGone={isLaid} />
          </div>
          <p role="status" className="sr-only">
            {!isLaid && 'One moment'}
          </p>
          {isLaid && <InHand sheets={sheets} placeOf={(path) => whereItLies(tableRef.current!, path)} />}
        </main>
      </SceneContext>
    </TableContext>
  )
}
