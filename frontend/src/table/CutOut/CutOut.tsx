import type { Ref } from 'react'
import { useScene } from '../SceneContext/SceneContext'
import { spot, type Box } from '../spot/spot'

interface Props {
  src: string
  at: Box
  className?: string
  ref?: Ref<HTMLImageElement>
}

// Something that isn't always on the table, or that moves. It was painted into the photo and cut out again,
// so on exactly the same spot it has the right light and shadow.
export default function CutOut({ src, at, className = '', ref }: Props) {
  const { scale } = useScene()
  return (
    <img
      ref={ref}
      src={src}
      alt=""
      className={`absolute max-w-none animate-appear motion-reduce:animate-none ${className}`}
      style={spot(scale, at)}
    />
  )
}
