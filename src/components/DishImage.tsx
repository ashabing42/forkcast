import { useState, type ReactNode } from 'react'

type DishImageProps = {
  /** Web address of the photo. Without one, the fallback shows. */
  src: string | null | undefined
  className: string
  /** What to show when there's no photo, or it doesn't load (no signal, a broken link). */
  fallback: ReactNode
}

/** A dish photo that quietly falls back to the grey placeholder when there isn't one or it won't load. */
export function DishImage({ src, className, fallback }: DishImageProps) {
  const [failed, setFailed] = useState<string | null>(null)
  if (!src || failed === src) return <>{fallback}</>
  return <img className={className} src={src} alt="" loading="lazy" decoding="async" onError={() => setFailed(src)} />
}
