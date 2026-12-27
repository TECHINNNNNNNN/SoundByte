import { useCallback, useRef, useState } from 'react'
import Wall from '../Wall/Wall'
import Cat from '../Cat/Cat'
import Menu from '../Menu/Menu'
import Knob from '../Knob/Knob'
import Radio from '../Radio/Radio'
import Tag from '../Tag/Tag'
import Awning from '../Awning/Awning'
import Prices from '../Prices/Prices'
import Sun from '../Sun/Sun'
import { useWeight } from '../useWeight/useWeight'
import styles from './Landing.module.css'

export default function Landing() {
  const [on, setOn] = useState(false)
  const stop = useCallback(() => setOn(false), [])
  const pageRef = useRef<HTMLElement>(null)
  useWeight(pageRef)

  return (
    <main ref={pageRef} className={styles.page}>
      <Wall>
        <Cat />
        <Menu />
        <Knob on={on} onPress={() => setOn(!on)} />
        <Radio on={on} onStop={stop} />
        <Tag on={on} />
      </Wall>
      <Awning />
      <Prices />
      <Sun />
    </main>
  )
}
