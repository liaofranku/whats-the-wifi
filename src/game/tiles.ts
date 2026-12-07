import { dialRing } from './dial'
import { FACE_H, INPUT, TILE_GAP, TRAY_Y, insideInput, tileWidth } from './layout'

export type Tile = {
  id: string
  ring: string[]
  ringIndex: number
  /** Set for tiles typed on the keyboard; they have no dial. */
  char?: string
  x: number
  y: number
  z: number
}

export const tileChar = (t: Tile) => t.char ?? t.ring[t.ringIndex]
export const hasDial = (t: Tile) => t.char === undefined && t.ring.length > 1

let nextId = 0
const newId = () => `t${nextId++}`

/** Lays the customer's attempt out as one centred row, the way it was typed. */
export function tilesFromAttempt(attempt: string, scale: number): Tile[] {
  const tiles = [...attempt].map((c) => ({ id: newId(), ring: c === ' ' ? [' '] : dialRing(c), ringIndex: 0, x: 0, y: 0, z: 0 }))
  return alignRow(tiles, scale)
}

export function alignRow<T extends Tile>(tiles: T[], scale: number): T[] {
  const widths = tiles.map((t) => tileWidth(hasDial(t), scale))
  const total = widths.reduce((a, b) => a + b, 0) + TILE_GAP * scale * Math.max(0, tiles.length - 1)
  let cursor = INPUT.x + INPUT.w / 2 - total / 2
  return tiles.map((t, i) => {
    const x = cursor + widths[i] / 2
    cursor += widths[i] + TILE_GAP * scale
    return { ...t, x, y: INPUT.y + INPUT.h / 2 }
  })
}

export function typedTile(char: string, slot: number, scale: number, z: number): Tile {
  const step = tileWidth(false, scale) + TILE_GAP * scale * 2
  const perRow = Math.max(1, Math.floor((INPUT.w - 40) / step))
  return {
    id: newId(),
    ring: [char],
    ringIndex: 0,
    char,
    z,
    x: INPUT.x + 20 + step / 2 + (slot % perRow) * step,
    y: TRAY_Y + Math.floor(slot / perRow) * (FACE_H * scale + 16),
  }
}

export function countedTiles(tiles: Tile[]) {
  return tiles.filter((t) => insideInput(t.x, t.y)).sort((a, b) => a.x - b.x)
}
