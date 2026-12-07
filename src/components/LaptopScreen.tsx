import { useCallback, useRef } from 'react'
import { INPUT, SCREEN_H, SCREEN_W, insideInput } from '../game/layout'
import type { Tile } from '../game/tiles'
import { Countdown } from './Countdown'
import { LetterTile } from './LetterTile'
import { WifiIcon } from './WifiIcon'

export type RoundStatus = 'playing' | 'checking' | 'connected' | 'timeout'

type Props = {
  tiles: Tile[]
  scale: number
  status: RoundStatus
  aligning: boolean
  dragId: string | null
  shakeKey: number
  shaking: boolean
  message: string | null
  timerActive: boolean
  endsAt: number
  stoppedAt: number | null
  onExpire: () => void
  onSubmit: () => void
  onDragStart: (id: string) => void
  onDrag: (id: string, x: number, y: number) => void
  onDragEnd: (id: string) => void
  onRoll: (id: string, delta: number) => void
}

export function LaptopScreen(props: Props) {
  const { tiles, scale, status, aligning, dragId, shakeKey, message } = props
  const screenRef = useRef<HTMLDivElement>(null)

  const toDesign = useCallback((clientX: number, clientY: number) => {
    const rect = screenRef.current!.getBoundingClientRect()
    return {
      x: ((clientX - rect.left) / rect.width) * SCREEN_W,
      y: ((clientY - rect.top) / rect.height) * SCREEN_H,
    }
  }, [])

  const dragged = tiles.find((t) => t.id === dragId)
  const hot = dragged ? insideInput(dragged.x, dragged.y) : false
  const locked = status === 'connected' || status === 'timeout'

  const inputClass = [
    'input-area absolute',
    hot && 'is-hot',
    status === 'connected' && 'is-success',
    status === 'timeout' && 'is-timeout',
    props.shaking && 'is-shaking',
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <div ref={screenRef} className="screen relative" style={{ width: SCREEN_W, height: SCREEN_H }}>
      <div className="absolute left-1/2 top-[64px] -translate-x-1/2">
        <WifiIcon connected={status === 'connected'} size={72} />
      </div>

      {props.timerActive && (
        <div className="absolute right-[52px] top-[40px]">
          <Countdown endsAt={props.endsAt} stoppedAt={props.stoppedAt} onExpire={props.onExpire} />
        </div>
      )}

      <label className="absolute text-right text-[30px] font-medium text-[#5b5146]" style={{ left: INPUT.x - 190, width: 160, top: INPUT.y + INPUT.h / 2 - 20 }}>
        Password
      </label>

      <div key={shakeKey} className={inputClass} style={{ left: INPUT.x, top: INPUT.y, width: INPUT.w, height: INPUT.h }} />

      <button
        type="button"
        onClick={props.onSubmit}
        disabled={status !== 'playing'}
        className="absolute flex items-center justify-center gap-3 rounded-[24px] bg-[#2f2a24] text-[28px] font-semibold text-white shadow-[0_4px_0_#16130f] transition hover:bg-[#40392f] active:translate-y-[3px] active:shadow-[0_1px_0_#16130f] disabled:cursor-default disabled:opacity-40"
        style={{ left: INPUT.x + INPUT.w + 30, top: INPUT.y + INPUT.h / 2 - 40, width: 160, height: 80 }}
      >
        Enter <span className="text-[24px] opacity-70">↵</span>
      </button>

      {message && (
        <p
          key={`${message}-${shakeKey}`}
          className={`pop-in absolute left-0 right-0 text-center text-[26px] font-medium ${status === 'connected' ? 'text-[#2f9e62]' : status === 'timeout' ? 'text-[#8d8476]' : 'text-[#d6453a]'}`}
          style={{ top: INPUT.y - 70 }}
        >
          {message}
        </p>
      )}

      {tiles.map((tile) => (
        <LetterTile
          key={tile.id}
          tile={tile}
          scale={scale}
          counted={insideInput(tile.x, tile.y)}
          animating={aligning}
          locked={locked}
          success={status === 'connected'}
          dragging={tile.id === dragId}
          toDesign={toDesign}
          onDragStart={props.onDragStart}
          onDrag={props.onDrag}
          onDragEnd={props.onDragEnd}
          onRoll={props.onRoll}
        />
      ))}
    </div>
  )
}
