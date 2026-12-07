import { DIAL_W, FACE_H, FACE_W, INPUT, SCREEN_H, SCREEN_W, insideInput, tileWidth } from '../game/layout'
import { hasDial, tileChar, type Tile } from '../game/tiles'
import type { Game } from '../game/useGame'

export const FONT = '"Pixelify Sans Variable", monospace'
export const ENTER = { x: INPUT.x + INPUT.w + 30, y: INPUT.y + INPUT.h / 2 - 40, w: 160, h: 80 }

const C = {
  ink: '#5a3e2b',
  cream: '#fff8ec',
  tileShadow: '#e3c39c',
  typed: '#cfe6f3',
  typedShadow: '#a9cde2',
  success: '#dcefd4',
  successShadow: '#a6cf9e',
  wood: '#d39b65',
  rose: '#f1a597',
  sage: '#7fa77a',
  muted: '#b9a48e',
  bad: '#d0705f',
}

/** Smoothed per-tile display state, so moves, snaps and dial rolls animate on the canvas. */
export type TileAnim = { x: number; y: number; ringIndex: number; roll: number; dir: number }

export function stepAnims(anims: Map<string, TileAnim>, tiles: Tile[], dragId: string | null, dt: number) {
  const k = 1 - Math.exp(-dt * 20)
  const live = new Set<string>()
  for (const t of tiles) {
    live.add(t.id)
    let a = anims.get(t.id)
    if (!a) {
      a = { x: t.x, y: t.y, ringIndex: t.ringIndex, roll: 0, dir: 1 }
      anims.set(t.id, a)
    }
    if (t.id === dragId) {
      a.x = t.x
      a.y = t.y
    } else {
      a.x += (t.x - a.x) * k
      a.y += (t.y - a.y) * k
    }
    if (a.ringIndex !== t.ringIndex) {
      const n = t.ring.length
      const fwd = (t.ringIndex - a.ringIndex + n) % n
      a.dir = fwd <= n / 2 ? 1 : -1
      a.ringIndex = t.ringIndex
      a.roll = 1
    }
    a.roll = Math.max(0, a.roll - dt * 7)
  }
  for (const id of anims.keys()) if (!live.has(id)) anims.delete(id)
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath()
  ctx.roundRect(x, y, w, h, r)
}

function drawWifi(ctx: CanvasRenderingContext2D, cx: number, cy: number, on: boolean) {
  const color = on ? C.sage : C.muted
  ctx.save()
  ctx.strokeStyle = color
  ctx.fillStyle = color
  ctx.lineWidth = 7
  ctx.lineCap = 'round'
  ctx.globalAlpha = on ? 1 : 0.6
  for (const r of [48, 32, 16]) {
    ctx.beginPath()
    ctx.arc(cx, cy + 22, r, Math.PI * 1.22, Math.PI * 1.78)
    ctx.stroke()
  }
  ctx.globalAlpha = 1
  ctx.beginPath()
  ctx.arc(cx, cy + 24, 5, 0, Math.PI * 2)
  ctx.fill()
  if (!on) {
    ctx.beginPath()
    ctx.moveTo(cx - 34, cy - 30)
    ctx.lineTo(cx + 34, cy + 30)
    ctx.stroke()
  }
  ctx.restore()
}

function drawTile(ctx: CanvasRenderingContext2D, t: Tile, a: TileAnim, s: number, counted: boolean, success: boolean, lifted: boolean) {
  const dial = hasDial(t)
  const w = tileWidth(dial, s)
  const h = FACE_H * s
  const left = a.x - w / 2
  const top = a.y - h / 2 - (lifted ? 6 * s : 0)
  const fw = FACE_W * s
  const typed = t.char !== undefined
  const fill = success && counted ? C.success : typed ? C.typed : C.cream
  const shadow = success && counted ? C.successShadow : typed ? C.typedShadow : C.tileShadow

  ctx.save()
  ctx.globalAlpha = counted ? 1 : 0.45

  if (dial) {
    const dx = left + fw - 4 * s
    const dw = DIAL_W * s + 4 * s
    const dh = 58 * s
    const dy = top + (h - dh) / 2
    roundRect(ctx, dx, dy + 5 * s, dw, dh, 10 * s)
    ctx.fillStyle = C.tileShadow
    ctx.fill()
    roundRect(ctx, dx, dy, dw, dh, 10 * s)
    ctx.fillStyle = C.wood
    ctx.fill()
    ctx.lineWidth = 3.5 * s
    ctx.strokeStyle = C.ink
    ctx.stroke()
    ctx.fillStyle = 'rgba(90,62,43,0.35)'
    for (let yy = dy + 6 * s; yy < dy + dh - 4 * s; yy += 7 * s) ctx.fillRect(dx + 3 * s, yy, 3 * s, 2.5 * s)
    const n = t.ring.length
    ctx.fillStyle = C.cream
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.font = `700 ${15 * s}px ${FONT}`
    ctx.fillText(t.ring[t.ringIndex], dx + dw / 2 + 1 * s, dy + dh / 2)
    ctx.globalAlpha *= 0.55
    ctx.font = `600 ${11 * s}px ${FONT}`
    ctx.fillText(t.ring[(t.ringIndex - 1 + n) % n], dx + dw / 2 + 1 * s, dy + dh / 2 - 17 * s)
    ctx.fillText(t.ring[(t.ringIndex + 1) % n], dx + dw / 2 + 1 * s, dy + dh / 2 + 17 * s)
    ctx.globalAlpha = counted ? 1 : 0.45
  }

  roundRect(ctx, left, top + 6 * s, fw, h, 15 * s)
  ctx.fillStyle = shadow
  ctx.fill()
  roundRect(ctx, left, top, fw, h, 15 * s)
  ctx.fillStyle = fill
  ctx.fill()
  ctx.lineWidth = 4 * s
  ctx.strokeStyle = C.ink
  ctx.stroke()

  const ch = tileChar(t)
  ctx.save()
  roundRect(ctx, left, top, fw, h, 15 * s)
  ctx.clip()
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  if (ch === ' ') {
    ctx.fillStyle = 'rgba(90,62,43,0.3)'
    ctx.fillRect(left + fw * 0.25, top + h * 0.62, fw * 0.5, 4 * s)
  } else {
    const off = a.roll * a.dir * h * 0.6
    ctx.globalAlpha *= 1 - a.roll * 0.8
    ctx.fillStyle = C.ink
    ctx.font = `700 ${46 * s}px ${FONT}`
    ctx.fillText(ch, left + fw / 2, top + h / 2 + 2 * s + off)
  }
  ctx.restore()
  ctx.restore()
}

/** Draws the laptop screen in design units (SCREEN_W x SCREEN_H); the caller scales the context. */
export function drawScreen(ctx: CanvasRenderingContext2D, game: Game, anims: Map<string, TileAnim>, now: number, shakeStart: number) {
  const { tiles, scale, status, dragId, message, phase } = game

  const bg = ctx.createLinearGradient(0, 0, SCREEN_W, SCREEN_H)
  bg.addColorStop(0, '#fdf1e4')
  bg.addColorStop(0.55, '#f8e8e6')
  bg.addColorStop(1, '#efe6f3')
  ctx.fillStyle = bg
  ctx.fillRect(0, 0, SCREEN_W, SCREEN_H)
  ctx.fillStyle = 'rgba(90,62,43,0.06)'
  for (let y = 22; y < SCREEN_H; y += 44) for (let x = 22; x < SCREEN_W; x += 44) ctx.fillRect(x - 3, y - 3, 6, 6)

  drawWifi(ctx, SCREEN_W / 2, 92, status === 'connected')

  if (phase === 'round') {
    const left = Math.max(0, (game.endsAt - (game.stoppedAt ?? now)) / 1000)
    const urgent = left <= 3 && game.stoppedAt === null
    ctx.globalAlpha = urgent ? 0.75 + 0.25 * Math.sin(now / 80) : 1
    ctx.fillStyle = urgent ? C.bad : C.ink
    ctx.font = `700 56px ${FONT}`
    ctx.textAlign = 'right'
    ctx.textBaseline = 'middle'
    ctx.fillText(left.toFixed(1), SCREEN_W - 52, 80)
    ctx.globalAlpha = 1
  }

  ctx.fillStyle = C.ink
  ctx.font = `600 36px ${FONT}`
  ctx.textAlign = 'right'
  ctx.textBaseline = 'middle'
  ctx.fillText('Password', INPUT.x - 30, INPUT.y + INPUT.h / 2)

  const st = (now - shakeStart) / 380
  const shake = st >= 0 && st < 1 ? Math.sin(st * 30) * 14 * (1 - st) : 0
  const dragged = tiles.find((t) => t.id === dragId)
  const hot = dragged ? insideInput(dragged.x, dragged.y) : false
  ctx.save()
  ctx.translate(shake, 0)
  roundRect(ctx, INPUT.x, INPUT.y, INPUT.w, INPUT.h, 36)
  ctx.fillStyle = status === 'connected' ? 'rgba(181,211,174,0.35)' : hot ? 'rgba(207,230,243,0.45)' : 'rgba(255,255,255,0.5)'
  ctx.fill()
  ctx.setLineDash(status === 'connected' ? [] : [2, 16])
  ctx.lineCap = 'round'
  ctx.lineWidth = 7
  ctx.strokeStyle = status === 'connected' ? C.sage : st >= 0 && st < 1 ? C.bad : hot ? '#6fa8d6' : '#d1b08f'
  ctx.stroke()
  ctx.restore()

  const enabled = status === 'playing'
  ctx.globalAlpha = enabled ? 1 : 0.45
  roundRect(ctx, ENTER.x, ENTER.y + 7, ENTER.w, ENTER.h, 26)
  ctx.fillStyle = C.ink
  ctx.fill()
  roundRect(ctx, ENTER.x, ENTER.y, ENTER.w, ENTER.h, 26)
  ctx.fillStyle = C.rose
  ctx.fill()
  ctx.lineWidth = 5
  ctx.strokeStyle = C.ink
  ctx.stroke()
  ctx.fillStyle = C.ink
  ctx.font = `700 34px ${FONT}`
  ctx.textAlign = 'center'
  ctx.fillText('Enter ↵', ENTER.x + ENTER.w / 2, ENTER.y + ENTER.h / 2 + 2)
  ctx.globalAlpha = 1

  if (message) {
    ctx.fillStyle = status === 'connected' ? C.sage : status === 'timeout' ? C.muted : C.bad
    ctx.font = `600 32px ${FONT}`
    ctx.textAlign = 'center'
    ctx.fillText(message, SCREEN_W / 2, INPUT.y - 52)
  }

  const ordered = [...tiles].sort((a, b) => (a.id === dragId ? 1 : b.id === dragId ? -1 : a.z - b.z))
  for (const t of ordered) {
    const a = anims.get(t.id)
    if (a) drawTile(ctx, t, a, scale, insideInput(t.x, t.y), status === 'connected', t.id === dragId)
  }
}

/** Topmost tile part under a design-space point. */
export function hitTile(tiles: Tile[], scale: number, x: number, y: number): { tile: Tile; part: 'face' | 'dial' } | null {
  const ordered = [...tiles].sort((a, b) => b.z - a.z)
  for (const t of ordered) {
    const dial = hasDial(t)
    const w = tileWidth(dial, scale)
    const h = FACE_H * scale
    const left = t.x - w / 2
    if (y < t.y - h / 2 || y > t.y + h / 2 || x < left || x > left + w) continue
    return { tile: t, part: dial && x > left + FACE_W * scale - 4 * scale ? 'dial' : 'face' }
  }
  return null
}
