export const SCREEN_W = 1440
export const SCREEN_H = 900
export const BEZEL = 34
export const LID_W = SCREEN_W + BEZEL * 2
export const LID_H = SCREEN_H + BEZEL * 2
export const DECK_W = LID_W
export const DECK_H = 540
export const WORLD_W = DECK_W
export const WORLD_H = LID_H + DECK_H

export const INPUT = { x: 250, y: 360, w: 940, h: 180 }
export const TRAY_Y = INPUT.y + INPUT.h + 110

export const FACE_W = 56
export const FACE_H = 72
export const DIAL_W = 18
export const TILE_GAP = 6

export function tileWidth(hasDial: boolean, scale: number) {
  return (FACE_W + (hasDial ? DIAL_W : 0)) * scale
}

export function insideInput(x: number, y: number) {
  return x >= INPUT.x && x <= INPUT.x + INPUT.w && y >= INPUT.y && y <= INPUT.y + INPUT.h
}

export function clampToScreen(x: number, y: number) {
  return {
    x: Math.min(SCREEN_W - 30, Math.max(30, x)),
    y: Math.min(SCREEN_H - 30, Math.max(30, y)),
  }
}

/** Shrinks tiles so a long attempt still fits on one line inside the input. */
export function tileScaleFor(length: number) {
  const needed = length * (FACE_W + DIAL_W + TILE_GAP)
  return Math.min(1, (INPUT.w - 60) / needed)
}
