import { useEffect, useRef, useState } from 'react'
import { Keyboard, type Ghost } from './components/Keyboard'
import { LaptopScreen, type RoundStatus } from './components/LaptopScreen'
import { timeLimitFor } from './game/editDistance'
import { BEZEL, DECK_H, DECK_W, LID_H, LID_W, WORLD_H, WORLD_W, clampToScreen, tileScaleFor } from './game/layout'
import { DAYS } from './game/puzzles'
import { alignRow, countedTiles, tileChar, tilesFromAttempt, typedTile, type Tile } from './game/tiles'
import { useCamera } from './hooks/useCamera'

type Phase = 'intro' | 'round' | 'dayEnd' | 'done'
type View = 'screen' | 'keyboard'
type Result = { name: string; attempt: string; ok: boolean; tries: number }

const DAY_NAMES = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday']
const CHECK_MS = 300
const NEXT_AFTER_SUCCESS_MS = 1500
const NEXT_AFTER_TIMEOUT_MS = 2200

export default function App() {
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
  const [shift, setShift] = useState(false)
  const [pressedKey, setPressedKey] = useState<string | null>(null)
  const [ghosts, setGhosts] = useState<Ghost[]>([])
  const [newSinceLookDown, setNewSinceLookDown] = useState(0)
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

  const camera = useCamera(view)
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
    setShift(false)
    setGhosts([])
    setNewSinceLookDown(0)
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

  const onExpire = () => {
    if (statusRef.current === 'playing') timeOut()
    else if (statusRef.current === 'checking') expiredWhileChecking.current = true
  }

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

  const pressKey = (keyId: string, typed?: string) => {
    if (statusRef.current !== 'playing') return
    flashKey(keyId)
    if (keyId === 'shift') {
      setShift((s) => !s)
      return
    }
    const char = typed ?? (keyId === 'space' ? ' ' : shift ? keyId.toUpperCase() : keyId)
    if (typed === undefined && shift) setShift(false)
    const tile = typedTile(char, typedCountRef.current++, scale, ++zCounter.current)
    setTiles((ts) => [...ts, tile])
    setNewSinceLookDown((n) => n + 1)
    const id = ghostId.current++
    setGhosts((g) => [...g, { id, keyId, char }])
    later(() => setGhosts((g) => g.filter((x) => x.id !== id)), 560)
  }

  const lookDown = () => {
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

  const handleKey = (e: KeyboardEvent) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return
    if (phase !== 'round') {
      if (e.key === 'Enter') {
        e.preventDefault()
        primaryCardAction()
      }
      return
    }
    if (e.key === 'Enter') {
      e.preventDefault()
      submit()
      return
    }
    if (view === 'keyboard') {
      if (e.key === 'ArrowUp' || e.key === 'Escape') lookUp()
      else if (/^[a-zA-Z0-9 ]$/.test(e.key)) {
        e.preventDefault()
        pressKey(e.key === ' ' ? 'space' : e.key.toLowerCase(), e.key)
      }
      return
    }
    const onTile = (e.target as HTMLElement | null)?.closest?.('[data-tile]')
    if (e.key === 'ArrowDown' && !onTile) {
      e.preventDefault()
      lookDown()
    }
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

  const lidLeft = (WORLD_W - LID_W) / 2

  return (
    <div className="relative h-full w-full overflow-clip">
      <div className="camera absolute left-0 top-0 origin-top-left" style={{ width: WORLD_W, height: WORLD_H, transform: camera.transform, touchAction: 'none' }}>
        <div className="lid absolute" style={{ left: lidLeft, top: 0, width: LID_W, height: LID_H }}>
          <div className="absolute left-1/2 top-[13px] h-[8px] w-[8px] -translate-x-1/2 rounded-full bg-[#0d0d10] ring-2 ring-[#2c2c31]" />
          <div className="absolute" style={{ left: BEZEL, top: BEZEL }}>
            <LaptopScreen
              tiles={tiles}
              scale={scale}
              status={status}
              aligning={aligning}
              dragId={dragId}
              shakeKey={shakeKey}
              shaking={shaking}
              message={message}
              timerActive={phase === 'round'}
              endsAt={endsAt}
              stoppedAt={stoppedAt}
              onExpire={onExpire}
              onSubmit={submit}
              onDragStart={(id) => {
                const z = ++zCounter.current
                setDragId(id)
                setTiles((ts) => ts.map((t) => (t.id === id ? { ...t, z } : t)))
              }}
              onDrag={(id, x, y) => setTiles((ts) => ts.map((t) => (t.id === id ? { ...t, ...clampToScreen(x, y) } : t)))}
              onDragEnd={() => setDragId(null)}
              onRoll={(id, delta) =>
                setTiles((ts) =>
                  ts.map((t) => (t.id === id ? { ...t, ringIndex: (((t.ringIndex + delta) % t.ring.length) + t.ring.length) % t.ring.length } : t)),
                )
              }
            />
          </div>
        </div>
        <div className="deck absolute flex justify-center pt-[34px]" style={{ left: 0, top: LID_H, width: DECK_W, height: DECK_H }}>
          <div className="absolute left-1/2 top-0 h-[10px] w-[300px] -translate-x-1/2 rounded-b-[10px] bg-[#9c9ca3]" />
          <Keyboard shift={shift} pressedKey={pressedKey} ghosts={ghosts} onKey={(k) => pressKey(k)} />
        </div>
      </div>

      <Hud dayIndex={dayIndex} customerIndex={customerIndex} customerName={customer.name} line={phase === 'round' && view === 'screen' ? customer.line : null} password={day.password} compact={camera.compact} />

      {phase === 'round' && view === 'screen' && (
        <button
          type="button"
          onClick={lookDown}
          className="hud-glass look-nudge fixed bottom-3 left-1/2 flex whitespace-nowrap -translate-x-1/2 items-center gap-3 rounded-full px-5 py-2.5 text-sm font-medium shadow-lg transition hover:bg-[rgb(20_14_10/0.8)]"
        >
          <ChevronDown />
          Look down at keyboard
          <kbd className="rounded-md border border-white/25 px-1.5 py-0.5 font-mono text-xs text-white/70">↓</kbd>
        </button>
      )}
      {phase === 'round' && view === 'keyboard' && (
        <button
          type="button"
          onClick={lookUp}
          className="hud-glass fixed left-1/2 top-4 flex whitespace-nowrap -translate-x-1/2 items-center gap-3 rounded-full px-5 py-2.5 text-sm font-medium shadow-lg transition hover:bg-[rgb(20_14_10/0.8)]"
        >
          <ChevronDown className="rotate-180" />
          Look up at screen
          {newSinceLookDown > 0 && (
            <span key={newSinceLookDown} className="pop-in rounded-full bg-[#8fb0ff] px-2 py-0.5 text-xs font-semibold text-[#14203d]">
              +{newSinceLookDown} {newSinceLookDown === 1 ? 'tile' : 'tiles'}
            </span>
          )}
          <kbd className="rounded-md border border-white/25 px-1.5 py-0.5 font-mono text-xs text-white/70">↑</kbd>
        </button>
      )}

      {camera.portrait && (
        <p className="hud-glass fixed bottom-20 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full px-4 py-2 text-xs">Turn your phone sideways for a bigger laptop.</p>
      )}

      {phase !== 'round' && (
        <Card phase={phase} dayIndex={dayIndex} results={dayResults} totals={shiftTotals} onPrimary={primaryCardAction} />
      )}
    </div>
  )
}

function Hud(props: { dayIndex: number; customerIndex: number; customerName: string; line: string | null; password: string; compact: boolean }) {
  const { dayIndex, customerIndex, customerName, line, password, compact } = props
  const total = DAYS[dayIndex].customers.length
  const pad = compact ? 'px-3 py-1.5' : 'px-4 py-2.5'
  return (
    <div className={`pointer-events-none fixed inset-x-0 top-0 flex flex-wrap items-start justify-between gap-x-4 gap-y-3 px-4 sm:flex-nowrap sm:px-6 ${compact ? 'pt-2' : 'pt-4'}`}>
      <div className={`hud-glass shrink-0 rounded-2xl ${pad}`}>
        <div className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#f5d9b0]/70">
          Day {dayIndex + 1} · {DAY_NAMES[dayIndex]}
        </div>
        <div className="text-sm font-medium">
          Customer {Math.min(customerIndex + 1, total)} of {total}
        </div>
      </div>

      {line && (
        <div key={`${dayIndex}-${customerIndex}`} className={`pop-in relative order-last min-w-0 max-w-[560px] basis-full rounded-2xl bg-[#fffaf1] text-[#2b2118] shadow-xl sm:order-none sm:flex-1 sm:basis-auto ${pad}`}>
          <div className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#9a7b57]">{customerName}</div>
          <div className={`leading-snug ${compact ? 'text-[13px]' : 'text-sm sm:text-[15px]'}`}>“{line}”</div>
          <span className="absolute -bottom-2 left-8 h-4 w-4 rotate-45 bg-[#fffaf1]" />
        </div>
      )}

      <div className={`sticky-note shrink-0 rounded-sm text-[#4a3b12] ${pad}`}>
        <div className="text-[11px] font-semibold uppercase tracking-[0.12em] opacity-70">Today's wifi</div>
        <div className={`font-[family-name:var(--font-hand)] leading-tight ${compact ? 'text-base' : 'text-lg'}`}>{password}</div>
      </div>
    </div>
  )
}

function Card(props: { phase: Phase; dayIndex: number; results: Result[]; totals: { ok: number; total: number }; onPrimary: () => void }) {
  const { phase, dayIndex, results, totals, onPrimary } = props
  const day = DAYS[dayIndex]
  const connected = results.filter((r) => r.ok).length

  return (
    <div className="fixed inset-0 grid place-items-center bg-[rgb(20_12_6/0.55)] p-4 backdrop-blur-[2px]">
      <div className="pop-in w-full max-w-md rounded-3xl bg-[#fffaf1] p-7 text-[#2b2118] shadow-2xl">
        {phase === 'intro' && (
          <>
            <div className="text-xs font-semibold uppercase tracking-[0.16em] text-[#9a7b57]">
              Day {dayIndex + 1} · {DAY_NAMES[dayIndex]}
            </div>
            <h1 className="mt-1 text-3xl font-bold tracking-tight">{dayIndex === 0 ? "What's the wifi?" : 'New day, new password'}</h1>
            <p className="mt-3 text-[15px] leading-relaxed text-[#5b4a3a]">
              Today's password is <span className="rounded bg-[#ffef8a] px-1.5 py-0.5 font-mono font-semibold text-[#3b2d20]">{day.password}</span>. Customers will hand you
              their laptop with whatever they typed. Fix it before they give up.
            </p>
            <ul className="mt-4 space-y-1.5 text-sm text-[#5b4a3a]">
              <li>
                <b className="font-semibold text-[#2b2118]">Move</b> a letter by dragging its tile.
              </li>
              <li>
                <b className="font-semibold text-[#2b2118]">Change</b> a letter by rolling the brass dial beside it.
              </li>
              <li>
                <b className="font-semibold text-[#2b2118]">Remove</b> a letter by dragging it out of the dotted box.
              </li>
              <li>
                <b className="font-semibold text-[#2b2118]">Add</b> a letter by looking down at the keyboard.
              </li>
            </ul>
          </>
        )}
        {phase === 'dayEnd' && (
          <>
            <div className="text-xs font-semibold uppercase tracking-[0.16em] text-[#9a7b57]">End of {DAY_NAMES[dayIndex]}</div>
            <h1 className="mt-1 text-3xl font-bold tracking-tight">
              {connected} of {results.length} connected
            </h1>
            <ul className="mt-4 divide-y divide-[#eadfcd] text-sm">
              {results.map((r) => (
                <li key={r.name} className="flex items-center justify-between gap-3 py-2">
                  <span className="min-w-0">
                    <span className="font-medium">{r.name}</span>{' '}
                    <span className="truncate font-mono text-xs text-[#8a7560]">typed “{r.attempt}”</span>
                  </span>
                  <span className={`shrink-0 font-medium ${r.ok ? 'text-[#2f9e62]' : 'text-[#c0503f]'}`}>
                    {r.ok ? `Connected${r.tries ? ` (${r.tries + 1} tries)` : ''}` : 'Gave up'}
                  </span>
                </li>
              ))}
            </ul>
          </>
        )}
        {phase === 'done' && (
          <>
            <div className="text-xs font-semibold uppercase tracking-[0.16em] text-[#9a7b57]">Shift over</div>
            <h1 className="mt-1 text-3xl font-bold tracking-tight">
              {totals.ok} of {totals.total} customers online
            </h1>
            <p className="mt-3 text-[15px] leading-relaxed text-[#5b4a3a]">That's every day in this prototype. Play again to try for a perfect week.</p>
          </>
        )}
        <button
          type="button"
          onClick={onPrimary}
          className="mt-6 w-full rounded-2xl bg-[#2f2a24] py-3 text-base font-semibold text-white shadow-[0_3px_0_#16130f] transition hover:bg-[#40392f] active:translate-y-[2px]"
        >
          {phase === 'intro' ? (dayIndex === 0 ? 'Open the café' : `Start ${DAY_NAMES[dayIndex]}`) : phase === 'dayEnd' ? (dayIndex + 1 < DAYS.length ? 'Go home for the night' : 'See the week') : 'Play again'}
          <span className="ml-2 text-sm opacity-60">↵</span>
        </button>
      </div>
    </div>
  )
}

function ChevronDown({ className = '' }: { className?: string }) {
  return (
    <svg className={className} width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path d="M6 9l6 6 6-6" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}
