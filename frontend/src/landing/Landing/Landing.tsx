import { useCallback, useRef, useState } from 'react'
import Wall from '../Wall/Wall'
import Cat from '../Cat/Cat'
import Menu from '../Menu/Menu'
import Knob from '../Knob/Knob'
import Radio from '../Radio/Radio'
import Tag from '../Tag/Tag'
import Awning from '../Awning/Awning'
import CookieNote from '../CookieNote/CookieNote'
import Prices from '../Prices/Prices'
import Gate from '../Gate/Gate'
import Sun from '../Sun/Sun'
import { useWeight } from '../useWeight/useWeight'
import { useCurtain } from '../useCurtain/useCurtain'
import styles from './Landing.module.css'

export default function Landing() {
  const [on, setOn] = useState(false)
  const stop = useCallback(() => setOn(false), [])
  const pageRef = useRef<HTMLElement>(null)
  useWeight(pageRef)
  const open = useCurtain(pageRef)

  return (
    <main ref={pageRef} className={`${styles.page} ${open ? styles.open : ''}`}>
      <Wall>
        {/* the big files wait until the curtain is open, so the wall loads faster */}
        {open && <Cat />}
        <Menu early={open} />
        <Knob on={on} onPress={() => setOn(!on)} />
        <Radio on={on} onStop={stop} early={open} />
        <Tag on={on} />
      </Wall>
      <Awning />
      <div className={styles.closing}>
        <Prices showBoard={open} />
        <Gate />
      </div>
      <Sun />
      {import.meta.env.VITE_GA_ID && <CookieNote />}
    </main>
  )
}
