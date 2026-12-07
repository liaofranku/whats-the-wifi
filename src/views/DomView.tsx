import { BEZEL, DECK_H, DECK_W, LID_H, LID_W, WORLD_H, WORLD_W } from '../game/layout'
import type { Game } from '../game/useGame'
import { Keyboard } from '../components/Keyboard'
import { LaptopScreen } from '../components/LaptopScreen'
import { Hud, LookZones } from '../components/Overlays'
import { CozyScene, PixelScene } from '../components/SceneDecor'
import { useCamera } from '../hooks/useCamera'

export function DomView({ game, theme }: { game: Game; theme: 'classic' | 'cozy' | 'pixel' }) {
  const camera = useCamera(game.view)
  const lidLeft = (WORLD_W - LID_W) / 2

  return (
    <div className="relative h-full w-full overflow-clip">
      {theme === 'cozy' && <CozyScene />}
      {theme === 'pixel' && <PixelScene />}

      <div className="camera absolute left-0 top-0 origin-top-left" style={{ width: WORLD_W, height: WORLD_H, transform: camera.transform, touchAction: 'none' }}>
        <div className="lid absolute" style={{ left: lidLeft, top: 0, width: LID_W, height: LID_H }}>
          <div className="absolute left-1/2 top-[13px] h-[8px] w-[8px] -translate-x-1/2 rounded-full bg-[#0d0d10] ring-2 ring-[#2c2c31]" />
          <div className="absolute" style={{ left: BEZEL, top: BEZEL }}>
            <LaptopScreen game={game} />
          </div>
        </div>
        <div className={`deck absolute flex justify-center pt-[30px] ${game.view === 'keyboard' ? '' : 'is-dormant'}`} style={{ left: 0, top: LID_H, width: DECK_W, height: DECK_H }}>
          <Keyboard enabled={game.view === 'keyboard'} shift={game.shift} pressedKey={game.pressedKey} ghosts={game.ghosts} onKey={game.pressKey} />
        </div>
      </div>

      <Hud game={game} compact={camera.compact} />
      <LookZones game={game} seamY={camera.seamY} />

      {camera.portrait && (
        <p className="ui-hint pointer-events-none fixed bottom-14 left-1/2 z-20 -translate-x-1/2 whitespace-nowrap">Turn your phone sideways for a bigger laptop.</p>
      )}
    </div>
  )
}
