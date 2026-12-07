import { useCallback, useRef } from 'react'
import { INPUT, SCREEN_H, SCREEN_W, insideInput } from '../game/layout'
import type { Game } from '../game/useGame'
import { Countdown } from './Countdown'
import { LetterTile } from './LetterTile'
import { WifiIcon } from './WifiIcon'

export function LaptopScreen({ game }: { game: Game }) {
  const { tiles, scale, status, aligning, dragId, shakeKey, shaking, message } = game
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

  const inputClass = ['input-area absolute', hot && 'is-hot', status === 'connected' && 'is-success', status === 'timeout' && 'is-timeout', shaking && 'is-shaking']
    .filter(Boolean)
    .join(' ')
  const messageTone = status === 'connected' ? 'is-ok' : status === 'timeout' ? 'is-muted' : 'is-bad'

  return (
    <div ref={screenRef} className="screen relative" style={{ width: SCREEN_W, height: SCREEN_H }}>
      <div className="screen-decor" aria-hidden />
      <div className="absolute left-1/2 top-[64px] -translate-x-1/2">
        <WifiIcon connected={status === 'connected'} size={72} />
      </div>

      {game.phase === 'round' && (
        <div className="absolute right-[52px] top-[40px]">
          <Countdown endsAt={game.endsAt} stoppedAt={game.stoppedAt} />
        </div>
      )}

      <label className="screen-label absolute text-right" style={{ left: INPUT.x - 190, width: 160, top: INPUT.y + INPUT.h / 2 - 20 }}>
        Password
      </label>

      <div key={shakeKey} className={inputClass} style={{ left: INPUT.x, top: INPUT.y, width: INPUT.w, height: INPUT.h }} />

      <button
        type="button"
        onClick={game.submit}
        disabled={status !== 'playing'}
        className="enter-btn absolute flex items-center justify-center gap-3"
        style={{ left: INPUT.x + INPUT.w + 30, top: INPUT.y + INPUT.h / 2 - 40, width: 160, height: 80 }}
      >
        Enter <span className="text-[24px] opacity-70">↵</span>
      </button>

      {message && (
        <p key={`${message}-${shakeKey}`} className={`screen-msg pop-in absolute left-0 right-0 text-center ${messageTone}`} style={{ top: INPUT.y - 70 }}>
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
          onDragStart={game.startDrag}
          onDrag={game.drag}
          onDragEnd={game.endDrag}
          onRoll={game.roll}
        />
      ))}
    </div>
  )
}
