import { useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent, type WheelEvent } from 'react'
import { FACE_H, tileWidth } from '../game/layout'
import { hasDial, tileChar, type Tile } from '../game/tiles'

type Point = { x: number; y: number }

type Props = {
  tile: Tile
  scale: number
  counted: boolean
  animating: boolean
  locked: boolean
  success: boolean
  dragging: boolean
  toDesign: (clientX: number, clientY: number) => Point
  onDragStart: (id: string) => void
  onDrag: (id: string, x: number, y: number) => void
  onDragEnd: (id: string) => void
  onRoll: (id: string, delta: number) => void
}

const DIAL_STEP = 16
const WHEEL_STEP = 40

export function LetterTile(props: Props) {
  const { tile, scale, counted, animating, locked, success, dragging, toDesign } = props
  const dial = hasDial(tile)
  const width = tileWidth(dial, scale)
  const height = FACE_H * scale
  const char = tileChar(tile)
  const ring = tile.ring
  const prev = ring[(tile.ringIndex - 1 + ring.length) % ring.length]
  const next = ring[(tile.ringIndex + 1) % ring.length]

  const [rollDir, setRollDir] = useState<'next' | 'prev' | null>(null)
  const grab = useRef<Point | null>(null)
  const dialDrag = useRef<{ startY: number; applied: number; moved: boolean } | null>(null)
  const wheelAccum = useRef(0)

  const roll = (delta: number) => {
    if (locked || !dial || delta === 0) return
    setRollDir(delta > 0 ? 'next' : 'prev')
    props.onRoll(tile.id, delta)
  }

  const onFaceDown = (e: PointerEvent<HTMLDivElement>) => {
    if (locked || e.button !== 0) return
    // Keep keyboard focus where it was, so arrow keys still pan the camera after a drag.
    e.preventDefault()
    e.currentTarget.setPointerCapture(e.pointerId)
    const p = toDesign(e.clientX, e.clientY)
    grab.current = { x: p.x - tile.x, y: p.y - tile.y }
    props.onDragStart(tile.id)
  }
  const onFaceMove = (e: PointerEvent<HTMLDivElement>) => {
    if (!grab.current) return
    const p = toDesign(e.clientX, e.clientY)
    props.onDrag(tile.id, p.x - grab.current.x, p.y - grab.current.y)
  }
  const onFaceUp = () => {
    if (!grab.current) return
    grab.current = null
    props.onDragEnd(tile.id)
  }

  const onDialDown = (e: PointerEvent<HTMLDivElement>) => {
    if (locked || e.button !== 0) return
    e.preventDefault()
    e.stopPropagation()
    e.currentTarget.setPointerCapture(e.pointerId)
    dialDrag.current = { startY: toDesign(e.clientX, e.clientY).y, applied: 0, moved: false }
  }
  const onDialMove = (e: PointerEvent<HTMLDivElement>) => {
    const d = dialDrag.current
    if (!d) return
    const dy = toDesign(e.clientX, e.clientY).y - d.startY
    if (Math.abs(dy) > 4) d.moved = true
    // Dragging down pulls the letter above into the window, like rolling a real lock wheel.
    const steps = -Math.trunc(dy / (DIAL_STEP * scale))
    if (steps !== d.applied) {
      roll(steps - d.applied)
      d.applied = steps
    }
  }
  const onDialUp = (e: PointerEvent<HTMLDivElement>) => {
    const d = dialDrag.current
    dialDrag.current = null
    if (!d || d.moved) return
    const rect = e.currentTarget.getBoundingClientRect()
    roll(e.clientY < rect.top + rect.height / 2 ? -1 : 1)
  }

  const onWheel = (e: WheelEvent<HTMLDivElement>) => {
    if (!dial) return
    wheelAccum.current += e.deltaY
    if (Math.abs(wheelAccum.current) >= WHEEL_STEP) {
      roll(Math.sign(wheelAccum.current))
      wheelAccum.current = 0
    }
  }

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
      e.preventDefault()
      e.stopPropagation()
      roll(e.key === 'ArrowUp' ? -1 : 1)
    }
  }

  const style = {
    '--s': scale,
    width,
    height,
    transform: `translate(${tile.x - width / 2}px, ${tile.y - height / 2}px)`,
    opacity: counted ? 1 : 0.42,
    zIndex: dragging ? 10_000 : tile.z,
  } as CSSProperties

  const faceClass = ['tile-face', tile.char !== undefined && 'is-typed', success && counted && 'is-success']
    .filter(Boolean)
    .join(' ')

  return (
    <div
      className={['tile', animating && 'is-animating', dragging && 'is-dragging'].filter(Boolean).join(' ')}
      style={style}
      tabIndex={locked ? -1 : 0}
      role="group"
      aria-label={`Tile ${char === ' ' ? 'space' : char}${dial ? ', has a dial' : ''}${counted ? '' : ', outside the password box'}`}
      onWheel={onWheel}
      onKeyDown={onKeyDown}
      data-tile
    >
      <div className="tile-lift">
        <div className={faceClass} onPointerDown={onFaceDown} onPointerMove={onFaceMove} onPointerUp={onFaceUp} onPointerCancel={onFaceUp}>
          {char === ' ' ? (
            <span className="glyph tile-space">␣</span>
          ) : (
            <span key={`${char}-${tile.ringIndex}`} className={`glyph ${rollDir ? `roll-${rollDir}` : ''}`}>
              {char}
            </span>
          )}
        </div>
        {dial && (
          <div
            className="dial"
            onPointerDown={onDialDown}
            onPointerMove={onDialMove}
            onPointerUp={onDialUp}
            onPointerCancel={() => (dialDrag.current = null)}
            aria-hidden
          >
            <div className="dial-stack">
              <span className="peek">{prev}</span>
              <span className="current">{char}</span>
              <span className="peek">{next}</span>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
