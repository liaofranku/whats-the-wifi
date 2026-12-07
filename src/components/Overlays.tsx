import { DAYS } from '../game/puzzles'
import { STYLES, type StyleId } from '../game/styles'
import { DAY_NAMES, type Game } from '../game/useGame'


export function Hud({ game, compact }: { game: Game; compact: boolean }) {
  const { dayIndex, customerIndex, customer, day, phase, view } = game
  const total = DAYS[dayIndex].customers.length
  const pad = compact ? 'px-3 py-1.5' : 'px-4 py-2.5'
  const line = phase === 'round' && view === 'screen' ? customer.line : null
  return (
    <div className={`pointer-events-none fixed inset-x-0 top-0 z-20 flex flex-wrap items-start justify-between gap-x-4 gap-y-3 px-4 sm:flex-nowrap sm:px-6 ${compact ? 'pt-2' : 'pt-4'}`}>
      <div className={`ui-chip shrink-0 ${pad}`}>
        <div className="ui-chip-eyebrow">
          Day {dayIndex + 1} · {DAY_NAMES[dayIndex]}
        </div>
        <div className="ui-chip-text">
          Customer {Math.min(customerIndex + 1, total)} of {total}
        </div>
      </div>

      {line && (
        <div key={`${dayIndex}-${customerIndex}`} className={`ui-bubble pop-in relative order-last min-w-0 max-w-[560px] basis-full sm:order-none sm:flex-1 sm:basis-auto ${pad}`}>
          <div className="ui-bubble-name">{customer.name}</div>
          <div className={`ui-bubble-text ${compact ? 'text-[13px]' : 'text-sm sm:text-[15px]'}`}>“{line}”</div>
        </div>
      )}

      <div className={`ui-note shrink-0 ${pad}`}>
        <div className="ui-note-eyebrow">Today's wifi</div>
        <div className={`ui-note-text ${compact ? 'text-base' : 'text-lg'}`}>{day.password}</div>
      </div>
    </div>
  )
}

/** Click targets that pan the view: below the screen to look down, above the keyboard to look up. */
export function LookZones({ game, seamY, blurPeek }: { game: Game; seamY: number; blurPeek?: boolean }) {
  if (game.phase !== 'round') return null
  if (game.view === 'screen') {
    return (
      <button
        type="button"
        aria-label="Look down at the keyboard"
        onClick={game.lookDown}
        className={`look-zone fixed inset-x-0 bottom-0 z-10 grid place-items-center ${blurPeek ? 'blur-peek' : ''}`}
        style={{ top: seamY }}
      >
        <span className="ui-hint look-hint flex items-center gap-2">
          <Chevron /> Look down
        </span>
      </button>
    )
  }
  return (
    <button
      type="button"
      aria-label="Look up at the screen"
      onClick={game.lookUp}
      className="look-zone is-up fixed inset-x-0 top-0 z-10 flex items-end justify-center pb-4"
      style={{ height: seamY }}
    >
      <span className="ui-hint look-hint flex items-center gap-2">
        <Chevron up /> Look up
        {game.newSinceLookDown > 0 && (
          <span key={game.newSinceLookDown} className="ui-badge pop-in">
            +{game.newSinceLookDown} {game.newSinceLookDown === 1 ? 'tile' : 'tiles'}
          </span>
        )}
      </span>
    </button>
  )
}

export function Card({ game }: { game: Game }) {
  const { phase, dayIndex, dayResults: results, shiftTotals: totals, primaryCardAction } = game
  if (phase === 'round') return null
  const day = DAYS[dayIndex]
  const connected = results.filter((r) => r.ok).length

  return (
    <div className="ui-backdrop fixed inset-0 z-30 grid place-items-center p-4">
      <div className="ui-card pop-in w-full max-w-md p-7">
        {phase === 'intro' && (
          <>
            <div className="ui-eyebrow">
              Day {dayIndex + 1} · {DAY_NAMES[dayIndex]}
            </div>
            <h1 className="ui-title mt-1">{dayIndex === 0 ? "What's the wifi?" : 'New day, new password'}</h1>
            <p className="ui-body mt-3">
              Today's password is <span className="ui-code">{day.password}</span>. Customers will hand you their laptop with whatever they typed. Fix it before they
              give up.
            </p>
            <ul className="ui-body ui-list-plain mt-4 space-y-1.5 text-sm">
              <li>
                <b>Move</b> a letter by dragging its tile.
              </li>
              <li>
                <b>Change</b> a letter by rolling the dial beside it.
              </li>
              <li>
                <b>Remove</b> a letter by dragging it out of the dotted box.
              </li>
              <li>
                <b>Add</b> a letter by clicking below the screen to look down at the keyboard.
              </li>
            </ul>
          </>
        )}
        {phase === 'dayEnd' && (
          <>
            <div className="ui-eyebrow">End of {DAY_NAMES[dayIndex]}</div>
            <h1 className="ui-title mt-1">
              {connected} of {results.length} connected
            </h1>
            <ul className="ui-list mt-4 text-sm">
              {results.map((r) => (
                <li key={r.name} className="flex items-center justify-between gap-3 py-2">
                  <span className="min-w-0">
                    <span className="font-medium">{r.name}</span> <span className="ui-muted truncate text-xs">typed “{r.attempt}”</span>
                  </span>
                  <span className={`shrink-0 font-medium ${r.ok ? 'ui-ok' : 'ui-bad'}`}>
                    {r.ok ? `Connected${r.tries ? ` (${r.tries + 1} tries)` : ''}` : 'Gave up'}
                  </span>
                </li>
              ))}
            </ul>
          </>
        )}
        {phase === 'done' && (
          <>
            <div className="ui-eyebrow">Shift over</div>
            <h1 className="ui-title mt-1">
              {totals.ok} of {totals.total} customers online
            </h1>
            <p className="ui-body mt-3">That's every day in this prototype. Play again to try for a perfect week.</p>
          </>
        )}
        <button type="button" onClick={primaryCardAction} className="ui-btn mt-6 w-full py-3">
          {phase === 'intro' ? (dayIndex === 0 ? 'Open the café' : `Start ${DAY_NAMES[dayIndex]}`) : phase === 'dayEnd' ? (dayIndex + 1 < DAYS.length ? 'Go home for the night' : 'See the week') : 'Play again'}
          <span className="ml-2 text-sm opacity-60">↵</span>
        </button>
      </div>
    </div>
  )
}

export function StyleSwitcher({ value, onChange }: { value: StyleId; onChange: (s: StyleId) => void }) {
  return (
    <div className="ui-switcher fixed bottom-3 right-3 z-40 flex gap-1 p-1" role="radiogroup" aria-label="Art style">
      {STYLES.map((s) => (
        <button key={s.id} type="button" role="radio" aria-checked={value === s.id} onClick={() => onChange(s.id)} className={`px-2.5 py-1 text-xs ${value === s.id ? 'is-on' : ''}`}>
          {s.label}
        </button>
      ))}
    </div>
  )
}

function Chevron({ up = false }: { up?: boolean }) {
  return (
    <svg className={up ? 'rotate-180' : ''} width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path d="M6 9l6 6 6-6" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}
