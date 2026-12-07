import { useEffect, useRef, useState } from 'react'

type Props = {
  endsAt: number
  stoppedAt: number | null
  onExpire: () => void
}

export function Countdown({ endsAt, stoppedAt, onExpire }: Props) {
  const [now, setNow] = useState(() => performance.now())
  const expire = useRef(onExpire)
  useEffect(() => {
    expire.current = onExpire
  })

  useEffect(() => {
    if (stoppedAt !== null) return
    let frame = 0
    const tick = () => {
      const t = performance.now()
      setNow(t)
      if (t >= endsAt) {
        expire.current()
        return
      }
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [endsAt, stoppedAt])

  const left = Math.max(0, (endsAt - (stoppedAt ?? now)) / 1000)
  const urgent = left <= 3 && stoppedAt === null
  return (
    <div
      className={`font-mono text-[46px] font-bold tabular-nums tracking-tight ${urgent ? 'pulse-red text-[#d6453a]' : 'text-[#5b5146]'}`}
      aria-label={`${left.toFixed(1)} seconds left`}
    >
      {left.toFixed(1)}
    </div>
  )
}
