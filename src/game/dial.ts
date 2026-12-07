const LOOKALIKES: Record<string, string[]> = {
  a: ['@', '4'],
  b: ['8', '6'],
  e: ['3'],
  g: ['9', 'q'],
  i: ['l', '1', '!'],
  l: ['i', '1', '|'],
  o: ['0'],
  q: ['g'],
  s: ['5', '$'],
  t: ['7', '+'],
  z: ['2'],
  '0': ['o'],
  '1': ['l', 'i'],
  '3': ['e'],
  '4': ['a'],
  '5': ['s'],
  '7': ['t'],
  '8': ['b'],
  '9': ['g'],
  '@': ['a'],
  $: ['s'],
  '!': ['i'],
  '|': ['l'],
  '+': ['t'],
}

const KEY_ROWS = ['1234567890', 'qwertyuiop', 'asdfghjkl', 'zxcvbnm']

// Approximates the staggered QWERTY layout: each row sits about half a key right of the row above.
function keyboardNeighbors(lower: string): string[] {
  for (let r = 0; r < KEY_ROWS.length; r++) {
    const i = KEY_ROWS[r].indexOf(lower)
    if (i === -1) continue
    const picks = [
      KEY_ROWS[r][i - 1],
      KEY_ROWS[r][i + 1],
      KEY_ROWS[r - 1]?.[i],
      KEY_ROWS[r - 1]?.[i + 1],
      KEY_ROWS[r + 1]?.[i - 1],
      KEY_ROWS[r + 1]?.[i],
    ]
    return picks.filter((c): c is string => Boolean(c))
  }
  return []
}

const isLetter = (c: string) => c.toLowerCase() !== c.toUpperCase()
const swapCase = (c: string) => (c === c.toLowerCase() ? c.toUpperCase() : c.toLowerCase())

const MAX_RING = 8

/** The letters a tile's dial can roll through, starting with the tile's own letter. */
export function dialRing(char: string): string[] {
  if (char === ' ') return []
  const lower = char.toLowerCase()
  const upper = char !== lower
  const matchCase = (c: string) => (upper && isLetter(c) ? c.toUpperCase() : c)

  const ring = [
    char,
    ...(isLetter(char) ? [swapCase(char)] : []),
    ...(LOOKALIKES[lower] ?? []).map(matchCase),
    ...keyboardNeighbors(lower).map(matchCase),
  ]
  return [...new Set(ring)].slice(0, MAX_RING)
}
