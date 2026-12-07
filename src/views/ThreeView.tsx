import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { SCREEN_H, SCREEN_W } from '../game/layout'
import { hasDial, type Tile } from '../game/tiles'
import type { Game, View } from '../game/useGame'
import { Hud, LookZones } from '../components/Overlays'
import { buildScene, CRISP_LAYER, SCREEN_TEX_SCALE, type Laptop } from '../three/buildScene'
import { ENTER, FONT, drawScreen, hitTile, stepAnims, type TileAnim } from '../three/drawScreen'

const FOV = 38
const PAN_MS = 560
const DIAL_STEP = 16
const WHEEL_STEP = 40
/** Each scene pixel covers this many CSS pixels, so the café renders roughly 300 px tall. */
const pixelSizeFor = (h: number) => Math.max(2, Math.round(h / 300))

type Pose = { pos: THREE.Vector3; target: THREE.Vector3 }

function poseFor(view: View, laptop: Laptop, aspect: number): Pose {
  const half = Math.tan(THREE.MathUtils.degToRad(FOV) / 2)
  if (view === 'screen') {
    const visH = Math.max(laptop.screenSize.h / 0.54, laptop.screenSize.w / 0.8 / aspect)
    const dist = visH / (2 * half)
    const pos = laptop.screenCenter.clone().addScaledVector(laptop.screenNormal, dist)
    pos.y += 0.07
    return { pos, target: laptop.screenCenter.clone().add(new THREE.Vector3(0, -0.01, 0)) }
  }
  const back = Math.max(1, 1.5 / aspect)
  const c = laptop.keyboardCenter
  return { pos: new THREE.Vector3(c.x, c.y + 0.42 * back, c.z + 0.3 * back), target: new THREE.Vector3(c.x, c.y, c.z - 0.07) }
}

function seamFor(view: View, laptop: Laptop, w: number, h: number) {
  const cam = new THREE.PerspectiveCamera(FOV, w / h, 0.01, 10)
  const pose = poseFor(view, laptop, w / h)
  cam.position.copy(pose.pos)
  cam.lookAt(pose.target)
  cam.updateMatrixWorld()
  const p = laptop.screenBottom.clone().project(cam)
  return ((1 - p.y) / 2) * h
}

const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)

function makeGhostTexture(char: string) {
  const c = document.createElement('canvas')
  c.width = 64
  c.height = 80
  const ctx = c.getContext('2d')!
  ctx.fillStyle = '#a9cde2'
  ctx.beginPath()
  ctx.roundRect(4, 10, 56, 66, 12)
  ctx.fill()
  ctx.fillStyle = '#cfe6f3'
  ctx.strokeStyle = '#5a3e2b'
  ctx.lineWidth = 4
  ctx.beginPath()
  ctx.roundRect(4, 4, 56, 66, 12)
  ctx.fill()
  ctx.stroke()
  ctx.fillStyle = '#5a3e2b'
  ctx.font = `700 40px ${FONT}`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(char === ' ' ? '␣' : char, 32, 40)
  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

export function ThreeView({ game }: { game: Game }) {
  const hostRef = useRef<HTMLDivElement>(null)
  const gameRef = useRef(game)
  useEffect(() => {
    gameRef.current = game
  })
  const [seam, setSeam] = useState({ screen: 0, keyboard: 0 })
  const [compact, setCompact] = useState(() => window.innerHeight < 560)

  useEffect(() => {
    const host = hostRef.current!
    const laptop = buildScene()
    const renderer = new THREE.WebGLRenderer({ antialias: false })
    renderer.shadowMap.enabled = true
    renderer.shadowMap.type = THREE.BasicShadowMap
    renderer.shadowMap.autoUpdate = false
    renderer.autoClear = false
    const maxAniso = renderer.capabilities.getMaxAnisotropy()
    for (const tex of laptop.crispTextures) tex.anisotropy = maxAniso
    const canvas = renderer.domElement

    // The café renders into a small target that is blown up with nearest sampling; the screen and
    // key labels then draw at full resolution on top so text stays sharp.
    const lowRes = new THREE.WebGLRenderTarget(1, 1, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter })
    const blitScene = new THREE.Scene()
    const blitCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1)
    const blitMat = new THREE.MeshBasicMaterial({ map: lowRes.texture, depthTest: false, depthWrite: false })
    const blitGeo = new THREE.PlaneGeometry(2, 2)
    blitScene.add(new THREE.Mesh(blitGeo, blitMat))
    canvas.style.touchAction = 'none'
    canvas.style.display = 'block'
    host.appendChild(canvas)
    const camera = new THREE.PerspectiveCamera(FOV, 1, 0.01, 10)
    const ctx = laptop.screenCanvas.getContext('2d')!
    const anims = new Map<string, TileAnim>()

    let view = gameRef.current.view
    let from = poseFor(view, laptop, 1)
    let to = from
    let panStart = -Infinity
    const curTarget = new THREE.Vector3()

    const resize = () => {
      const w = host.clientWidth
      const h = host.clientHeight
      const px = pixelSizeFor(h)
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
      renderer.setSize(w, h)
      lowRes.setSize(Math.ceil(w / px), Math.ceil(h / px))
      camera.aspect = w / h
      camera.updateProjectionMatrix()
      from = to = poseFor(view, laptop, w / h)
      panStart = -Infinity
      setSeam({ screen: seamFor('screen', laptop, w, h), keyboard: seamFor('keyboard', laptop, w, h) })
      setCompact(h < 560)
    }
    resize()
    const ro = new ResizeObserver(resize)
    ro.observe(host)

    const raycaster = new THREE.Raycaster()
    const ndc = new THREE.Vector2()
    const screenPlane = new THREE.Plane()
    const tmp = new THREE.Vector3()
    const setRay = (e: PointerEvent | WheelEvent) => {
      const r = canvas.getBoundingClientRect()
      ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1)
      raycaster.setFromCamera(ndc, camera)
    }
    const screenPoint = (e: PointerEvent | WheelEvent) => {
      setRay(e)
      screenPlane.setFromNormalAndCoplanarPoint(laptop.screenNormal, laptop.screenCenter)
      if (!raycaster.ray.intersectPlane(screenPlane, tmp)) return null
      const local = laptop.screenMesh.worldToLocal(tmp.clone())
      return { x: (local.x / laptop.screenSize.w + 0.5) * SCREEN_W, y: (0.5 - local.y / laptop.screenSize.h) * SCREEN_H }
    }
    const onScreen = (p: { x: number; y: number } | null): p is { x: number; y: number } =>
      !!p && p.x >= 0 && p.x <= SCREEN_W && p.y >= 0 && p.y <= SCREEN_H
    const keyAt = (e: PointerEvent) => {
      setRay(e)
      const hit = raycaster.intersectObjects([...laptop.keys.values()], false)[0]
      return (hit?.object.userData.keyId as string | undefined) ?? null
    }
    const locked = () => {
      const g = gameRef.current
      return g.phase !== 'round' || g.status === 'connected' || g.status === 'timeout'
    }

    type Gesture = { kind: 'drag'; id: string; dx: number; dy: number } | { kind: 'dial'; id: string; startY: number; applied: number; moved: boolean; tile: Tile }
    let gesture: Gesture | null = null

    const onDown = (e: PointerEvent) => {
      const g = gameRef.current
      if (g.phase !== 'round' || e.button !== 0) return
      if (g.view === 'keyboard') {
        const key = keyAt(e)
        if (key) g.pressKey(key)
        return
      }
      const p = screenPoint(e)
      if (!onScreen(p) || locked()) return
      const hit = hitTile(g.tiles, g.scale, p.x, p.y)
      if (hit?.part === 'face') {
        gesture = { kind: 'drag', id: hit.tile.id, dx: p.x - hit.tile.x, dy: p.y - hit.tile.y }
        g.startDrag(hit.tile.id)
      } else if (hit?.part === 'dial') {
        gesture = { kind: 'dial', id: hit.tile.id, startY: p.y, applied: 0, moved: false, tile: hit.tile }
      } else if (p.x >= ENTER.x && p.x <= ENTER.x + ENTER.w && p.y >= ENTER.y && p.y <= ENTER.y + ENTER.h) {
        g.submit()
        return
      } else return
      canvas.setPointerCapture(e.pointerId)
    }

    const onMove = (e: PointerEvent) => {
      const g = gameRef.current
      if (gesture?.kind === 'drag') {
        const p = screenPoint(e)
        if (p) g.drag(gesture.id, p.x - gesture.dx, p.y - gesture.dy)
        return
      }
      if (gesture?.kind === 'dial') {
        const p = screenPoint(e)
        if (!p) return
        const dy = p.y - gesture.startY
        if (Math.abs(dy) > 4) gesture.moved = true
        const steps = -Math.trunc(dy / (DIAL_STEP * g.scale))
        if (steps !== gesture.applied) {
          g.roll(gesture.id, steps - gesture.applied)
          gesture.applied = steps
        }
        return
      }
      let cursor = 'default'
      if (g.phase === 'round' && g.view === 'keyboard') cursor = keyAt(e) ? 'pointer' : 'default'
      else if (g.phase === 'round') {
        const p = screenPoint(e)
        if (onScreen(p) && !locked()) {
          const hit = hitTile(g.tiles, g.scale, p.x, p.y)
          if (hit) cursor = hit.part === 'dial' ? 'ns-resize' : 'grab'
          else if (p.x >= ENTER.x && p.x <= ENTER.x + ENTER.w && p.y >= ENTER.y && p.y <= ENTER.y + ENTER.h) cursor = 'pointer'
        }
      }
      canvas.style.cursor = cursor
    }

    const onUp = (e: PointerEvent) => {
      const g = gameRef.current
      if (gesture?.kind === 'drag') g.endDrag()
      if (gesture?.kind === 'dial' && !gesture.moved) {
        const t = gesture.tile
        const p = screenPoint(e)
        if (p) g.roll(t.id, p.y < t.y ? -1 : 1)
      }
      gesture = null
    }

    let wheelAccum = 0
    const onWheel = (e: WheelEvent) => {
      const g = gameRef.current
      if (g.view !== 'screen' || locked()) return
      const p = screenPoint(e)
      if (!onScreen(p)) return
      const hit = hitTile(g.tiles, g.scale, p.x, p.y)
      if (!hit || !hasDial(hit.tile)) return
      wheelAccum += e.deltaY
      if (Math.abs(wheelAccum) >= WHEEL_STEP) {
        g.roll(hit.tile.id, Math.sign(wheelAccum))
        wheelAccum = 0
      }
    }

    canvas.addEventListener('pointerdown', onDown)
    canvas.addEventListener('pointermove', onMove)
    canvas.addEventListener('pointerup', onUp)
    canvas.addEventListener('pointercancel', onUp)
    canvas.addEventListener('wheel', onWheel, { passive: true })

    const ghosts = new Map<number, { mesh: THREE.Mesh; start: number }>()
    let lastShakeKey = gameRef.current.shakeKey
    let shakeStart = -Infinity
    let last = performance.now()
    let frame = 0

    const loop = () => {
      frame = requestAnimationFrame(loop)
      const now = performance.now()
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      const g = gameRef.current

      if (g.view !== view) {
        view = g.view
        const t = ease(Math.min(1, (now - panStart) / PAN_MS))
        from = { pos: from.pos.clone().lerp(to.pos, t), target: from.target.clone().lerp(to.target, t) }
        to = poseFor(view, laptop, camera.aspect)
        panStart = now
      }
      const t = ease(Math.min(1, (now - panStart) / PAN_MS))
      camera.position.lerpVectors(from.pos, to.pos, t)
      curTarget.lerpVectors(from.target, to.target, t)
      camera.lookAt(curTarget)

      if (g.shakeKey !== lastShakeKey) {
        lastShakeKey = g.shakeKey
        shakeStart = now
      }
      stepAnims(anims, g.tiles, g.dragId, dt)
      ctx.setTransform(SCREEN_TEX_SCALE, 0, 0, SCREEN_TEX_SCALE, 0, 0)
      drawScreen(ctx, g, anims, now, shakeStart)
      laptop.screenTexture.needsUpdate = true

      for (const [id, key] of laptop.keys) {
        const target = laptop.keyRestY - (g.pressedKey === id ? 0.005 : 0)
        key.position.y += (target - key.position.y) * Math.min(1, dt * 30)
        if (id === 'shift') {
          const top = (key.material as THREE.Material[])[2] as THREE.MeshToonMaterial
          top.color.set(g.shift ? '#cfe6f3' : '#ffffff')
        }
      }

      const liveGhosts = new Set(g.ghosts.map((x) => x.id))
      for (const gh of g.ghosts) {
        if (ghosts.has(gh.id)) continue
        const key = laptop.keys.get(gh.keyId)
        if (!key) continue
        const tex = makeGhostTexture(gh.char)
        const mesh = new THREE.Mesh(new THREE.PlaneGeometry(0.045, 0.056), new THREE.MeshBasicMaterial({ map: tex, transparent: true, fog: false }))
        mesh.layers.set(CRISP_LAYER)
        mesh.position.copy(key.getWorldPosition(new THREE.Vector3()))
        laptop.scene.add(mesh)
        ghosts.set(gh.id, { mesh, start: now })
      }
      for (const [id, gh] of ghosts) {
        const p = (now - gh.start) / 520
        if (p >= 1 || !liveGhosts.has(id)) {
          laptop.scene.remove(gh.mesh)
          gh.mesh.geometry.dispose()
          const m = gh.mesh.material as THREE.MeshBasicMaterial
          m.map?.dispose()
          m.dispose()
          ghosts.delete(id)
          continue
        }
        const key = laptop.keys.get(g.ghosts.find((x) => x.id === id)?.keyId ?? '')
        if (key) gh.mesh.position.copy(key.getWorldPosition(tmp)).add(new THREE.Vector3(0, 0.03 + ease(p) * 0.28, -ease(p) * 0.12))
        gh.mesh.quaternion.copy(camera.quaternion)
        const m = gh.mesh.material as THREE.MeshBasicMaterial
        m.opacity = p < 0.15 ? p / 0.15 : 1 - (p - 0.15) / 0.85
      }

      renderer.shadowMap.needsUpdate = true
      camera.layers.set(0)
      renderer.setRenderTarget(lowRes)
      renderer.clear()
      renderer.render(laptop.scene, camera)
      renderer.setRenderTarget(null)
      renderer.clear()
      renderer.render(blitScene, blitCam)
      renderer.clearDepth()
      camera.layers.set(CRISP_LAYER)
      const bg = laptop.scene.background
      laptop.scene.background = null
      renderer.render(laptop.scene, camera)
      laptop.scene.background = bg
    }
    frame = requestAnimationFrame(loop)

    if (import.meta.env.DEV) {
      const toClient = (world: THREE.Vector3) => {
        const p = world.clone().project(camera)
        const r = canvas.getBoundingClientRect()
        return { x: r.left + ((p.x + 1) / 2) * r.width, y: r.top + ((1 - p.y) / 2) * r.height }
      }
      Object.assign(window, {
        __three: {
          screenToClient: (x: number, y: number) =>
            toClient(laptop.screenMesh.localToWorld(new THREE.Vector3((x / SCREEN_W - 0.5) * laptop.screenSize.w, (0.5 - y / SCREEN_H) * laptop.screenSize.h, 0))),
          keyToClient: (id: string) => toClient(laptop.keys.get(id)!.getWorldPosition(new THREE.Vector3())),
          tiles: () => gameRef.current.tiles.map((t) => ({ id: t.id, x: t.x, y: t.y, char: t.char ?? t.ring[t.ringIndex], dial: hasDial(t), scale: gameRef.current.scale })),
        },
      })
    }

    return () => {
      cancelAnimationFrame(frame)
      ro.disconnect()
      canvas.removeEventListener('pointerdown', onDown)
      canvas.removeEventListener('pointermove', onMove)
      canvas.removeEventListener('pointerup', onUp)
      canvas.removeEventListener('pointercancel', onUp)
      canvas.removeEventListener('wheel', onWheel)
      for (const gh of ghosts.values()) {
        gh.mesh.geometry.dispose()
        ;(gh.mesh.material as THREE.MeshBasicMaterial).map?.dispose()
        ;(gh.mesh.material as THREE.Material).dispose()
      }
      laptop.dispose()
      lowRes.dispose()
      blitMat.dispose()
      blitGeo.dispose()
      renderer.dispose()
      canvas.remove()
    }
  }, [])

  return (
    <div className="relative h-full w-full overflow-clip">
      <div ref={hostRef} className="absolute inset-0" />
      <Hud game={game} compact={compact} />
      <LookZones game={game} seamY={game.view === 'screen' ? seam.screen : seam.keyboard} blurPeek />
    </div>
  )
}

