import type { CSSProperties } from 'react'
import { FACE_H, FACE_W } from '../game/layout'

export type Ghost = { id: number; keyId: string; char: string }

type Props = {
  enabled: boolean
  shift: boolean
  pressedKey: string | null
  ghosts: Ghost[]
  onKey: (keyId: string) => void
}

const K = 88
const GAP = 12
const ROWS: { keys: string[]; indent: number }[] = [
  { keys: [...'1234567890'], indent: 0 },
  { keys: [...'qwertyuiop'], indent: K * 0.35 },
  { keys: [...'asdfghjkl'], indent: K * 0.6 },
  { keys: ['shift', ...'zxcvbnm'], indent: 0 },
]

export function Keyboard({ enabled, shift, pressedKey, ghosts, onKey }: Props) {
  const label = (k: string) => (k.length === 1 && shift ? k.toUpperCase() : k)

  const key = (k: string, width = K) => {
    const isShift = k === 'shift'
    const isSpace = k === 'space'
    const className = ['keycap flex items-center justify-center', pressedKey === k && 'is-pressed', isShift && shift && 'is-on']
      .filter(Boolean)
      .join(' ')
    return (
      <button
        key={k}
        type="button"
        tabIndex={enabled ? 0 : -1}
        className={className}
        style={{ width, height: K, fontSize: isShift || isSpace ? 22 : undefined }}
        onPointerDown={(e) => {
          e.preventDefault()
          onKey(k)
        }}
        aria-label={isSpace ? 'space' : isShift ? 'shift' : label(k)}
      >
        {isSpace ? '' : isShift ? '⇧ shift' : label(k)}
        {ghosts
          .filter((g) => g.keyId === k)
          .map((g) => (
            <span key={g.id} className="ghost-tile" style={{ '--s': 1 } as CSSProperties}>
              <span className="tile-face is-typed" style={{ width: FACE_W, height: FACE_H }}>
                {g.char === ' ' ? <span className="glyph tile-space">␣</span> : g.char}
              </span>
            </span>
          ))}
      </button>
    )
  }

  return (
    <div className="flex flex-col items-center" style={{ gap: GAP, pointerEvents: enabled ? undefined : 'none' }} aria-hidden={!enabled}>
      {ROWS.map((row, i) => (
        <div key={i} className="flex" style={{ gap: GAP, marginLeft: row.indent }}>
          {row.keys.map((k) => key(k, k === 'shift' ? K * 1.6 : K))}
        </div>
      ))}
      <div className="flex" style={{ gap: GAP }}>
        {key('space', K * 6)}
      </div>
    </div>
  )
}
