import { useEffect, useState } from 'react'

function useRemaining(endsAt: number, stoppedAt: number | null) {
  const [now, setNow] = useState(() => performance.now())
  useEffect(() => {
    if (stoppedAt !== null) return
    let frame = 0
    const tick = () => {
      setNow(performance.now())
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [endsAt, stoppedAt])
  return Math.max(0, (endsAt - (stoppedAt ?? now)) / 1000)
}

export function Countdown({ endsAt, stoppedAt }: { endsAt: number; stoppedAt: number | null }) {
  const left = useRemaining(endsAt, stoppedAt)
  const urgent = left <= 3 && stoppedAt === null
  return (
    <div className={`countdown tabular-nums ${urgent ? 'is-urgent pulse-red' : ''}`} aria-label={`${left.toFixed(1)} seconds left`}>
      {left.toFixed(1)}
    </div>
  )
}
