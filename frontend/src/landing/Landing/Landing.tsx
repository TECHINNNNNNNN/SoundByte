import { useCallback, useState } from 'react'
import Wall from '../Wall/Wall'
import Cat from '../Cat/Cat'
import Knob from '../Knob/Knob'
import Radio from '../Radio/Radio'

export default function Landing() {
  const [on, setOn] = useState(false)
  const stop = useCallback(() => setOn(false), [])

  return (
    <main>
      <Wall>
        <Cat />
        <Knob on={on} onPress={() => setOn(!on)} />
        <Radio on={on} onStop={stop} />
      </Wall>
    </main>
  )
}
