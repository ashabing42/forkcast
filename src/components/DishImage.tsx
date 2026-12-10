import { useState, type ReactNode } from 'react'

type DishImageProps = {
  /** Web address of the photo. Without one, the fallback shows. */
  src: string | null | undefined
  className: string
  /** What to show when there's no photo, or it doesn't load (no signal, a broken link). */
  fallback: ReactNode
  /** Load it straight away: for the big photo at the top of a screen. Small ones wait until they're near. */
  eager?: boolean
}

/** A dish photo that quietly falls back to the grey placeholder when there isn't one or it won't load. */
export function DishImage({ src, className, fallback, eager = false }: DishImageProps) {
  const [failed, setFailed] = useState<string | null>(null)
  if (!src || failed === src) return <>{fallback}</>
  return (
    <img
      className={className}
      src={src}
      alt=""
      loading={eager ? 'eager' : 'lazy'}
      fetchPriority={eager ? 'high' : undefined}
      decoding="async"
      onError={() => setFailed(src)}
    />
  )
}
