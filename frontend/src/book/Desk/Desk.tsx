import { useRef } from 'react'
import { useAuth } from '../../context/AuthContext'
import { HomeContext } from '../../table/HomeContext/HomeContext'
import InHand from '../../table/InHand/InHand'
import { useSheets } from '../../table/InHand/useSheets/useSheets'
import Pens from '../../table/Pens/Pens'
import { LOG_IN, TABLE } from '../../table/pickedUp/pickedUp'
import { SceneContext } from '../../table/SceneContext/SceneContext'
import { useFit } from '../../table/useFit/useFit'
import measured from '../../table/useFit/window.module.css'
import { useFont } from '../../table/useFont/useFont'
import styles from './Desk.module.css'

// The papers that come up over the account book. They're the same as on the table, for people who can't get to it yet.
export default function Desk() {
  const { isAuthenticated } = useAuth()
  const windowRef = useRef<HTMLDivElement>(null)
  const scene = useFit(windowRef)
  const sheets = useSheets()
  const canWrite = useFont()

  return (
    <SceneContext value={scene}>
      <HomeContext value={isAuthenticated ? TABLE : LOG_IN}>
        <div className={styles.desk}>
          <div ref={windowRef} className={measured.window} />
          <Pens />
          {canWrite && <InHand sheets={sheets} />}
        </div>
      </HomeContext>
    </SceneContext>
  )
}
