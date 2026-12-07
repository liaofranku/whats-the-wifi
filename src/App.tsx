import { lazy, Suspense, useEffect, useState } from 'react'
import { Card } from './components/Overlays'
import { STYLES, type StyleId } from './game/styles'
import { useGame } from './game/useGame'
import { DomView } from './views/DomView'

const ThreeView = lazy(() => import('./views/ThreeView').then((m) => ({ default: m.ThreeView })))

const THEME_ATTR: Record<StyleId, string> = { classic: 'classic', cozy: 'cozy', pixel: 'pixel', '3d': 'pixel3d' }

function initialStyle(): StyleId {
  const param = new URLSearchParams(window.location.search).get('style')
  return STYLES.some((s) => s.id === param) ? (param as StyleId) : '3d'
}

export default function App() {
  const game = useGame()
  const [style] = useState<StyleId>(initialStyle)

  useEffect(() => {
    document.documentElement.dataset.theme = THEME_ATTR[style]
  }, [style])

  return (
    <>
      {style === '3d' ? (
        <Suspense fallback={null}>
          <ThreeView game={game} />
        </Suspense>
      ) : (
        <DomView game={game} theme={style} />
      )}
      <Card game={game} />
    </>
  )
}
