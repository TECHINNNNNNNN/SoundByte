// The pen bends the strokes a little, so no two letters are the same, and lets the ink run thinner here and there.
function Pen({ id, bend, ink }: { id: string; bend: string; ink: string }) {
  return (
    <filter id={id} x="-3%" y="-3%" width="106%" height="106%" colorInterpolationFilters="sRGB">
      <feTurbulence type="fractalNoise" baseFrequency={bend} numOctaves="1" seed="4" result="bend" />
      <feDisplacementMap in="SourceGraphic" in2="bend" scale="2" xChannelSelector="R" yChannelSelector="G" result="bent" />
      <feTurbulence type="fractalNoise" baseFrequency={ink} numOctaves="2" seed="9" />
      <feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -1.5 1.7" />
      <feComposite in="bent" operator="in" />
    </filter>
  )
}

const JUST_ALPHA = '0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0'

// The pencil also skips the dips in the paper (`grain`) and is pressed harder in one place than another (`press`).
// At the end everything turns the grey of graphite.
function Pencil({ id, bend, by, blur, grain, press }: Record<'id' | 'bend' | 'by' | 'blur' | 'grain' | 'press', string>) {
  return (
    <filter id={id} x="-3%" y="-3%" width="106%" height="106%" colorInterpolationFilters="sRGB">
      <feTurbulence type="fractalNoise" baseFrequency={bend} numOctaves="1" seed="4" result="bend" />
      <feDisplacementMap in="SourceGraphic" in2="bend" scale={by} xChannelSelector="R" yChannelSelector="G" result="bent" />
      <feGaussianBlur in="bent" stdDeviation={blur} result="soft" />
      <feTurbulence type="fractalNoise" baseFrequency={grain} numOctaves="2" seed="11" result="grain" />
      <feTurbulence type="fractalNoise" baseFrequency={press} numOctaves="2" seed="6" result="press" />
      <feComposite in="grain" in2="press" operator="arithmetic" k2="1.2" k3="0.3" result="tooth" />
      <feColorMatrix in="tooth" values={JUST_ALPHA} result="tooth" />
      <feComposite in="soft" in2="tooth" operator="arithmetic" k2="1.5" k3="2" k4="-2.05" result="mark" />
      <feColorMatrix in="mark" values={JUST_ALPHA} result="mark" />
      <feFlood floodColor="#424244" />
      <feComposite in2="mark" operator="in" />
    </filter>
  )
}

// What everything on the table is written with. The strokes are coarser on the table itself, because the writing
// there is twice as big and then laid down smaller.
export default function Pens() {
  return (
    <svg className="absolute size-0" aria-hidden="true">
      <Pen id="pen" bend=".045" ink=".1 .2" />
      <Pen id="pen-table" bend=".026" ink=".06 .12" />
      <Pencil id="pencil" bend=".045" by="2.2" blur=".35" grain=".75" press=".035 .05" />
      <Pencil id="pencil-table" bend=".028" by="3.52" blur=".56" grain=".469" press=".0219 .03125" />
    </svg>
  )
}
