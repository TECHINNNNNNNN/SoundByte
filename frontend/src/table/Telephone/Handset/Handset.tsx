import type { Ref } from 'react'
import CutOut from '../../CutOut/CutOut'
import { useScene } from '../../SceneContext/SceneContext'
import handsetTall from './handset-tall.webp'
import handset from './handset.webp'

// The part of the telephone you hold. It isn't in the photo, because it shakes when the telephone rings.
export default function Handset({ ref, className }: { ref?: Ref<HTMLImageElement>; className?: string }) {
  const tall = useScene().name === 'tall'
  return (
    <CutOut
      ref={ref}
      src={tall ? handsetTall : handset}
      at={tall ? [20, 45, 350, 165] : [150, 60, 320, 145]}
      className={className}
    />
  )
}
