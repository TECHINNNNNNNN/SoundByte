import { useState } from 'react'
import Wall from '../Wall/Wall'
import Cat from '../Cat/Cat'
import Knob from '../Knob/Knob'

export default function Landing() {
  const [on, setOn] = useState(false)

  return (
    <main>
      <Wall>
        <Cat />
        <Knob on={on} onPress={() => setOn(!on)} />
      </Wall>
    </main>
  )
}
