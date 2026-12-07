import { useEffect, useState } from 'react'
import { LID_H, LID_W, WORLD_H, WORLD_W } from '../game/layout'
import type { View } from '../game/useGame'

export function useViewportSize() {
  const [size, setSize] = useState(() => ({ w: window.innerWidth, h: window.innerHeight }))
  useEffect(() => {
    const onResize = () => setSize({ w: window.innerWidth, h: window.innerHeight })
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [])
  return size
}

/**
 * Fits the laptop lid below the HUD with a strip of keyboard peeking underneath,
 * and pans down to the keyboard when looking down.
 */
export function useCamera(view: View) {
  const { w, h } = useViewportSize()
  const compact = h < 560
  const top = compact ? 70 : 108
  const peek = compact ? 64 : 96
  const scale = Math.min((w - 24) / LID_W, (h - top - peek) / LID_H)
  const tx = w / 2 - (WORLD_W / 2) * scale
  const ty = view === 'screen' ? top + (h - top - peek) / 2 - (LID_H / 2) * scale : h - 16 - WORLD_H * scale
  return {
    transform: `translate(${tx}px, ${ty}px) scale(${scale})`,
    /** Viewport y where the screen ends and the keyboard begins. */
    seamY: ty + LID_H * scale,
    compact,
    portrait: h > w * 1.1,
  }
}
