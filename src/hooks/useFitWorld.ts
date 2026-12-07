import { useEffect, useState } from 'react'
import { WORLD_H, WORLD_W } from '../game/layout'

function useViewportSize() {
  const [size, setSize] = useState(() => ({ w: window.innerWidth, h: window.innerHeight }))
  useEffect(() => {
    const onResize = () => setSize({ w: window.innerWidth, h: window.innerHeight })
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [])
  return size
}

/** Fits the whole laptop, screen and keyboard, below the HUD. */
export function useFitWorld() {
  const { w, h } = useViewportSize()
  const compact = h < 560
  const top = compact ? 70 : 108
  const bottom = 16
  const scale = Math.min((w - 24) / WORLD_W, (h - top - bottom) / WORLD_H)
  const tx = w / 2 - (WORLD_W / 2) * scale
  const ty = top + (h - top - bottom) / 2 - (WORLD_H / 2) * scale
  return { transform: `translate(${tx}px, ${ty}px) scale(${scale})`, compact, portrait: h > w * 1.1 }
}
