import { useEffect, useState } from 'react'
import { LID_H, LID_W, WORLD_H, WORLD_W } from '../game/layout'

function useViewportSize() {
  const [size, setSize] = useState(() => ({ w: window.innerWidth, h: window.innerHeight }))
  useEffect(() => {
    const onResize = () => setSize({ w: window.innerWidth, h: window.innerHeight })
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [])
  return size
}

/** Fits the laptop lid to the viewport, and pans down to the keyboard when looking down. */
export function useCamera(view: 'screen' | 'keyboard') {
  const { w, h } = useViewportSize()
  const compact = h < 560
  const top = compact ? 70 : 108
  const bottom = compact ? 52 : 76
  const scale = Math.min((w - 24) / LID_W, (h - top - bottom) / LID_H)
  const tx = w / 2 - (WORLD_W / 2) * scale
  const ty = view === 'screen' ? top + (h - top - bottom) / 2 - (LID_H / 2) * scale : h - 16 - WORLD_H * scale
  return { transform: `translate(${tx}px, ${ty}px) scale(${scale})`, compact, portrait: h > w * 1.1 }
}
