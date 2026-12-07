import { useEffect, useRef, useState } from 'react'
import { timeLimitFor } from './editDistance'
import { clampToScreen, tileScaleFor } from './layout'
import { DAYS } from './puzzles'
import { alignRow, countedTiles, tileChar, tilesFromAttempt, typedTile, type Tile } from './tiles'

export type Phase = 'intro' | 'round' | 'dayEnd' | 'done'
export type View = 'screen' | 'keyboard'
export type RoundStatus = 'playing' | 'checking' | 'connected' | 'timeout'
export type Result = { name: string; attempt: string; ok: boolean; tries: number }
export type Ghost = { id: number; keyId: string; char: string }

export const DAY_NAMES = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday']
const CHECK_MS = 300
const NEXT_AFTER_SUCCESS_MS = 1500
const NEXT_AFTER_TIMEOUT_MS = 2200

/** All game state and actions, independent of how the game is drawn. */
export function useGame() {
  const [phase, setPhase] = useState<Phase>('intro')
  const [dayIndex, setDayIndex] = useState(0)
  const [customerIndex, setCustomerIndex] = useState(0)
  const [tiles, setTiles] = useState<Tile[]>([])
  const [scale, setScale] = useState(1)
  const [status, setStatusState] = useState<RoundStatus>('playing')
  const [aligning, setAligning] = useState(false)
  const [dragId, setDragId] = useState<string | null>(null)
  const [shakeKey, setShakeKey] = useState(0)
  const [shaking, setShaking] = useState(false)
  const [message, setMessage] = useState<string | null>(null)
  const [endsAt, setEndsAt] = useState(0)
  const [stoppedAt, setStoppedAt] = useState<number | null>(null)
  const [view, setView] = useState<View>('screen')
  const [newSinceLookDown, setNewSinceLookDown] = useState(0)
  const [shift, setShift] = useState(false)
  const [pressedKey, setPressedKey] = useState<string | null>(null)
  const [ghosts, setGhosts] = useState<Ghost[]>([])
  const [dayResults, setDayResults] = useState<Result[]>([])
  const [shiftTotals, setShiftTotals] = useState({ ok: 0, total: 0 })

  const statusRef = useRef(status)
  const tilesRef = useRef(tiles)
  useEffect(() => {
    tilesRef.current = tiles
  }, [tiles])
  const roundRef = useRef({ day: 0, customer: 0 })
  const triesRef = useRef(0)
  const typedCountRef = useRef(0)
  const expiredWhileChecking = useRef(false)
  const ghostId = useRef(0)
  const zCounter = useRef(0)
  const timers = useRef<number[]>([])

  const day = DAYS[dayIndex]
  const customer = day.customers[customerIndex]

  const setStatus = (s: RoundStatus) => {
    statusRef.current = s
    setStatusState(s)
  }
  const later = (fn: () => void, ms: number) => {
    timers.current.push(window.setTimeout(fn, ms))
  }
  const clearTimers = () => {
    timers.current.forEach(clearTimeout)
    timers.current = []
  }
  useEffect(() => clearTimers, [])

  const startRound = (d: number, c: number) => {
    clearTimers()
    const { attempt } = DAYS[d].customers[c]
    const s = tileScaleFor(attempt.length)
    roundRef.current = { day: d, customer: c }
    triesRef.current = 0
    typedCountRef.current = 0
    expiredWhileChecking.current = false
    setDayIndex(d)
    setCustomerIndex(c)
    setScale(s)
    setTiles(tilesFromAttempt(attempt, s))
    setStatus('playing')
    setAligning(false)
    setDragId(null)
    setMessage(null)
    setShaking(false)
    setView('screen')
    setNewSinceLookDown(0)
    setShift(false)
    setGhosts([])
    setEndsAt(performance.now() + timeLimitFor(attempt, DAYS[d].password) * 1000)
    setStoppedAt(null)
    setPhase('round')
  }

  const finishRound = (ok: boolean) => {
    const { day: d, customer: c } = roundRef.current
    const { name, attempt } = DAYS[d].customers[c]
    setDayResults((r) => [...r, { name, attempt, ok, tries: triesRef.current }])
    setShiftTotals((t) => ({ ok: t.ok + (ok ? 1 : 0), total: t.total + 1 }))
    later(
      () => {
        if (c + 1 < DAYS[d].customers.length) startRound(d, c + 1)
        else setPhase('dayEnd')
      },
      ok ? NEXT_AFTER_SUCCESS_MS : NEXT_AFTER_TIMEOUT_MS,
    )
  }

  const timeOut = () => {
    setStatus('timeout')
    setStoppedAt(performance.now())
    setView('screen')
    setDragId(null)
    setMessage('Out of time. They gave up and hotspotted off their phone.')
    finishRound(false)
  }

  const expire = useRef(() => {})
  useEffect(() => {
    expire.current = () => {
      if (statusRef.current === 'playing') timeOut()
      else if (statusRef.current === 'checking') expiredWhileChecking.current = true
    }
  })
  useEffect(() => {
    if (phase !== 'round' || stoppedAt !== null) return
    const id = window.setTimeout(() => expire.current(), Math.max(0, endsAt - performance.now()))
    return () => clearTimeout(id)
  }, [phase, endsAt, stoppedAt])

  const submit = () => {
    if (statusRef.current !== 'playing') return
    const { day: d } = roundRef.current
    const counted = countedTiles(tilesRef.current)
    const aligned = new Map(alignRow(counted, scale).map((t) => [t.id, t]))
    setView('screen')
    setTiles((ts) => ts.map((t) => aligned.get(t.id) ?? t))
    setAligning(true)
    setStatus('checking')
    setMessage(null)
    later(() => {
      setAligning(false)
      const guess = counted.map(tileChar).join('')
      if (guess === DAYS[d].password) {
        setStatus('connected')
        setStoppedAt(performance.now())
        setMessage('Connected')
        finishRound(true)
        return
      }
      triesRef.current += 1
      if (expiredWhileChecking.current) return timeOut()
      setStatus('playing')
      setMessage(guess ? 'Incorrect password' : 'Enter a password')
      setShakeKey((k) => k + 1)
      setShaking(true)
      later(() => setShaking(false), 420)
    }, CHECK_MS)
  }

  const flashKey = (keyId: string) => {
    setPressedKey(keyId)
    later(() => setPressedKey((p) => (p === keyId ? null : p)), 130)
  }

  const pressKey = (keyId: string) => {
    if (statusRef.current !== 'playing' || view !== 'keyboard') return
    flashKey(keyId)
    if (keyId === 'shift') {
      setShift((s) => !s)
      return
    }
    const char = keyId === 'space' ? ' ' : shift ? keyId.toUpperCase() : keyId
    if (shift) setShift(false)
    const tile = typedTile(char, typedCountRef.current++, scale, ++zCounter.current)
    setTiles((ts) => [...ts, tile])
    setNewSinceLookDown((n) => n + 1)
    const id = ghostId.current++
    setGhosts((g) => [...g, { id, keyId, char }])
    later(() => setGhosts((g) => g.filter((x) => x.id !== id)), 560)
  }

  const startDrag = (id: string) => {
    const z = ++zCounter.current
    setDragId(id)
    setTiles((ts) => ts.map((t) => (t.id === id ? { ...t, z } : t)))
  }
  const drag = (id: string, x: number, y: number) =>
    setTiles((ts) => ts.map((t) => (t.id === id ? { ...t, ...clampToScreen(x, y) } : t)))
  const endDrag = () => setDragId(null)
  const roll = (id: string, delta: number) =>
    setTiles((ts) =>
      ts.map((t) => (t.id === id ? { ...t, ringIndex: (((t.ringIndex + delta) % t.ring.length) + t.ring.length) % t.ring.length } : t)),
    )

  const lookDown = () => {
    if (phase !== 'round') return
    setNewSinceLookDown(0)
    setView('keyboard')
  }
  const lookUp = () => setView('screen')

  const primaryCardAction = () => {
    if (phase === 'intro') startRound(dayIndex, 0)
    else if (phase === 'dayEnd') {
      setDayResults([])
      if (dayIndex + 1 < DAYS.length) {
        setDayIndex(dayIndex + 1)
        setPhase('intro')
      } else setPhase('done')
    } else if (phase === 'done') {
      setShiftTotals({ ok: 0, total: 0 })
      setDayIndex(0)
      setPhase('intro')
    }
  }

  useEffect(() => {
    if (import.meta.env.DEV) Object.assign(window, { __startRound: startRound })
  })

  const handleKey = (e: KeyboardEvent) => {
    if (e.metaKey || e.ctrlKey || e.altKey || e.key !== 'Enter') return
    e.preventDefault()
    if (phase === 'round') submit()
    else primaryCardAction()
  }
  const keyHandler = useRef(handleKey)
  useEffect(() => {
    keyHandler.current = handleKey
  })
  useEffect(() => {
    const listener = (e: KeyboardEvent) => keyHandler.current(e)
    window.addEventListener('keydown', listener)
    return () => window.removeEventListener('keydown', listener)
  }, [])

  return {
    phase,
    dayIndex,
    customerIndex,
    day,
    customer,
    tiles,
    scale,
    status,
    aligning,
    dragId,
    shakeKey,
    shaking,
    message,
    endsAt,
    stoppedAt,
    view,
    newSinceLookDown,
    shift,
    pressedKey,
    ghosts,
    dayResults,
    shiftTotals,
    submit,
    pressKey,
    startDrag,
    drag,
    endDrag,
    roll,
    lookDown,
    lookUp,
    primaryCardAction,
  }
}

export type Game = ReturnType<typeof useGame>
