import pens from '../Hand/Hand.module.css'

const PLAY = 'M4 2.4C4.4 8 3.7 13 4.2 18.8 9 16.4 13.6 13.6 17.8 10.4 13.4 7.4 8.8 4.8 3.6 2.6'
const STOP = 'M3.5 4 16.6 3.2 17 17.4 4 17.8 3.3 3.6'

// The triangle or square in front of "Listen" and "Stop", drawn by hand
export default function PlayMark({ isOn }: { isOn: boolean }) {
  return (
    <svg
      className={pens.pen}
      viewBox="0 0 20 21"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.4"
      strokeLinejoin="round"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <path d={isOn ? STOP : PLAY} />
    </svg>
  )
}
