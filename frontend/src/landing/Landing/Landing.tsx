import { useCallback, useState } from 'react'
import Wall from '../Wall/Wall'
import Cat from '../Cat/Cat'
import Menu from '../Menu/Menu'
import Knob from '../Knob/Knob'
import Radio from '../Radio/Radio'
import Tag from '../Tag/Tag'

export default function Landing() {
  const [on, setOn] = useState(false)
  const stop = useCallback(() => setOn(false), [])

  return (
    <main>
      <Wall>
        <Cat />
        <Menu />
        <Knob on={on} onPress={() => setOn(!on)} />
        <Radio on={on} onStop={stop} />
        <Tag on={on} />
      </Wall>
    </main>
  )
}
