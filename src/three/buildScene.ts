import * as THREE from 'three'
import { KEY_ROWS } from '../game/keyLayout'
import { BEZEL, LID_H, LID_W, SCREEN_H, SCREEN_W } from '../game/layout'
import { FONT } from './drawScreen'

const INK = '#5a3e2b'

/** Three-step ramp for cel-shaded, flat-colour lighting. */
function toonRamp() {
  const data = new Uint8Array([90, 90, 90, 255, 170, 170, 170, 255, 255, 255, 255, 255])
  const tex = new THREE.DataTexture(data, 3, 1, THREE.RGBAFormat)
  tex.minFilter = THREE.NearestFilter
  tex.magFilter = THREE.NearestFilter
  tex.needsUpdate = true
  return tex
}

export type Laptop = {
  scene: THREE.Scene
  screenMesh: THREE.Mesh
  screenTexture: THREE.CanvasTexture
  screenCanvas: HTMLCanvasElement
  crispTextures: THREE.Texture[]
  keys: Map<string, THREE.Mesh>
  keyRestY: number
  /** World-space anchor points for camera framing. */
  screenCenter: THREE.Vector3
  screenNormal: THREE.Vector3
  screenBottom: THREE.Vector3
  screenSize: { w: number; h: number }
  keyboardCenter: THREE.Vector3
  dispose: () => void
}

export const SCREEN_TEX_SCALE = 1
/** Objects on this layer skip the low-res pass and render crisp at full resolution on top. */
export const CRISP_LAYER = 1

export function buildScene(): Laptop {
  const scene = new THREE.Scene()
  scene.background = new THREE.Color('#e9c7a6')
  scene.fog = new THREE.Fog('#e9c7a6', 2.2, 5)
  const ramp = toonRamp()
  const disposables: { dispose: () => void }[] = [ramp]
  const mat = (color: string, extra: THREE.MeshToonMaterialParameters = {}) => {
    const m = new THREE.MeshToonMaterial({ color, gradientMap: ramp, ...extra })
    disposables.push(m)
    return m
  }
  const geo = <T extends THREE.BufferGeometry>(g: T) => {
    disposables.push(g)
    return g
  }
  const add = (g: THREE.BufferGeometry, m: THREE.Material, x: number, y: number, z: number, parent: THREE.Object3D = scene) => {
    const mesh = new THREE.Mesh(geo(g), m)
    mesh.position.set(x, y, z)
    mesh.castShadow = true
    mesh.receiveShadow = true
    parent.add(mesh)
    return mesh
  }

  scene.add(new THREE.HemisphereLight('#fff1dc', '#7a4f36', 1.05))
  const sun = new THREE.DirectionalLight('#ffeacc', 1.6)
  sun.position.set(-1.6, 2.4, 0.6)
  sun.castShadow = true
  sun.shadow.mapSize.set(1024, 1024)
  sun.shadow.camera.left = -1.2
  sun.shadow.camera.right = 1.2
  sun.shadow.camera.top = 1.2
  sun.shadow.camera.bottom = -1.2
  sun.shadow.bias = -0.002
  scene.add(sun)
  const lamp = new THREE.PointLight('#ffcf8a', 1.6, 3.5, 1.4)
  lamp.position.set(0.45, 0.45, -0.4)
  scene.add(lamp)

  // Table and room
  add(new THREE.BoxGeometry(3.2, 0.08, 1.6), mat('#c98b58'), 0, -0.04, 0)
  for (let i = -3; i <= 3; i++) add(new THREE.BoxGeometry(0.008, 0.002, 1.6), mat('#b97f4d'), i * 0.42, 0.001, 0)
  const wall = add(new THREE.PlaneGeometry(6, 3), mat('#f2d6bd'), 0, 1.0, -1.1)
  wall.castShadow = false
  add(new THREE.BoxGeometry(6, 0.7, 0.04), mat('#e5b994'), 0, -0.05, -1.08)
  add(new THREE.BoxGeometry(6, 0.04, 0.06), mat('#f8dcc0'), 0, 0.3, -1.07)

  // Window with sky
  const skyCanvas = document.createElement('canvas')
  skyCanvas.width = 64
  skyCanvas.height = 64
  const sky = skyCanvas.getContext('2d')!
  const g = sky.createLinearGradient(0, 0, 0, 64)
  g.addColorStop(0, '#a9d4ea')
  g.addColorStop(1, '#fde7c8')
  sky.fillStyle = g
  sky.fillRect(0, 0, 64, 64)
  sky.fillStyle = '#fff6dc'
  sky.beginPath()
  sky.arc(40, 20, 7, 0, Math.PI * 2)
  sky.fill()
  const skyTex = new THREE.CanvasTexture(skyCanvas)
  skyTex.colorSpace = THREE.SRGBColorSpace
  disposables.push(skyTex)
  const skyMat = new THREE.MeshBasicMaterial({ map: skyTex })
  disposables.push(skyMat)
  const win = { x: -0.82, y: 0.52, w: 0.56, h: 0.4 }
  add(new THREE.PlaneGeometry(win.w, win.h), skyMat, win.x, win.y, -1.09)
  const frame = mat('#fff3e3')
  const bar = 0.04
  add(new THREE.BoxGeometry(win.w + bar * 2, bar, bar), frame, win.x, win.y - win.h / 2, -1.07)
  add(new THREE.BoxGeometry(win.w + bar * 2, bar, bar), frame, win.x, win.y + win.h / 2, -1.07)
  add(new THREE.BoxGeometry(bar, win.h, bar), frame, win.x - win.w / 2, win.y, -1.07)
  add(new THREE.BoxGeometry(bar, win.h, bar), frame, win.x + win.w / 2, win.y, -1.07)
  add(new THREE.BoxGeometry(0.025, win.h, 0.025), frame, win.x, win.y, -1.07)
  add(new THREE.BoxGeometry(win.w, 0.025, 0.025), frame, win.x, win.y, -1.07)
  add(new THREE.BoxGeometry(win.w + 0.14, 0.03, 0.1), frame, win.x, win.y - win.h / 2 - 0.03, -1.04)
  add(new THREE.CylinderGeometry(0.035, 0.028, 0.06, 8), mat('#e39672'), win.x - 0.16, win.y - win.h / 2 + 0.015, -1.02)
  add(new THREE.IcosahedronGeometry(0.045, 0), mat('#8fbb88'), win.x - 0.16, win.y - win.h / 2 + 0.07, -1.02)

  // Shelf with jars on the right wall
  const shelf = { x: 0.8, y: 0.3 }
  add(new THREE.BoxGeometry(0.62, 0.03, 0.16), mat('#c98f5e'), shelf.x, shelf.y, -1.02)
  add(new THREE.CylinderGeometry(0.045, 0.045, 0.12, 10), mat('#fbe3b5'), shelf.x - 0.22, shelf.y + 0.075, -1.0)
  add(new THREE.CylinderGeometry(0.04, 0.035, 0.09, 10), mat('#f1a597'), shelf.x - 0.08, shelf.y + 0.06, -1.0)
  add(new THREE.CylinderGeometry(0.045, 0.045, 0.15, 10), mat('#cfe6f3'), shelf.x + 0.06, shelf.y + 0.09, -1.0)
  add(new THREE.IcosahedronGeometry(0.065, 0), mat('#9cc495'), shelf.x + 0.21, shelf.y + 0.08, -1.0)
  add(new THREE.BoxGeometry(0.5, 0.025, 0.14), mat('#c98f5e'), shelf.x, shelf.y + 0.3, -1.02)
  add(new THREE.BoxGeometry(0.05, 0.13, 0.1), mat('#f9db7f'), shelf.x - 0.15, shelf.y + 0.38, -1.0)
  add(new THREE.BoxGeometry(0.04, 0.11, 0.1), mat('#9fc3a8'), shelf.x - 0.1, shelf.y + 0.37, -1.0)
  add(new THREE.BoxGeometry(0.05, 0.12, 0.1), mat('#f1a597'), shelf.x - 0.05, shelf.y + 0.375, -1.0)

  // Pendant lamp, hanging behind and to the right of the laptop
  const lampAt = { x: 0.58, y: 0.4, z: -0.62 }
  add(new THREE.CylinderGeometry(0.004, 0.004, 1.2, 4), mat(INK), lampAt.x, lampAt.y + 0.66, lampAt.z)
  add(new THREE.ConeGeometry(0.1, 0.11, 10, 1, true), mat('#f1a597', { side: THREE.DoubleSide }), lampAt.x, lampAt.y + 0.05, lampAt.z)
  const bulbMat = new THREE.MeshBasicMaterial({ color: '#fff2c4' })
  disposables.push(bulbMat)
  add(new THREE.SphereGeometry(0.028, 8, 6), bulbMat, lampAt.x, lampAt.y, lampAt.z)

  // Mug and plant on the table
  add(new THREE.CylinderGeometry(0.045, 0.04, 0.1, 12), mat('#fff8ec'), 0.48, 0.05, 0.02)
  add(new THREE.CylinderGeometry(0.04, 0.04, 0.005, 12), mat('#7a4a2c'), 0.48, 0.098, 0.02)
  const handle = add(new THREE.TorusGeometry(0.025, 0.008, 6, 10), mat('#fff8ec'), 0.53, 0.05, 0.02)
  handle.rotation.y = Math.PI / 2
  add(new THREE.BoxGeometry(0.2, 0.03, 0.14), mat('#f1a597'), -0.52, 0.015, 0.12)
  add(new THREE.BoxGeometry(0.18, 0.026, 0.13), mat('#cfe6f3'), -0.51, 0.043, 0.12)
  add(new THREE.BoxGeometry(0.19, 0.022, 0.135), mat('#f9db7f'), -0.52, 0.067, 0.12)
  add(new THREE.CylinderGeometry(0.09, 0.09, 0.008, 14), mat('#fff8ec'), 0.5, 0.004, 0.2)
  const croissant = add(new THREE.TorusGeometry(0.04, 0.018, 6, 10, Math.PI * 1.2), mat('#e8b25c'), 0.5, 0.024, 0.2)
  croissant.rotation.x = -Math.PI / 2
  add(new THREE.CylinderGeometry(0.06, 0.045, 0.09, 10), mat('#e39672'), -0.62, 0.045, -0.3)
  const leaf = mat('#8fbb88')
  add(new THREE.IcosahedronGeometry(0.06, 0), leaf, -0.62, 0.13, -0.3)
  add(new THREE.IcosahedronGeometry(0.045, 0), leaf, -0.66, 0.17, -0.28)
  add(new THREE.IcosahedronGeometry(0.04, 0), leaf, -0.58, 0.19, -0.32)

  // Laptop: base with keys, hinged lid with the game screen
  const laptopW = 0.62
  const baseD = 0.42
  const baseT = 0.02
  const laptop = new THREE.Group()
  scene.add(laptop)
  const shell = mat('#9fc3a8')
  add(new THREE.BoxGeometry(laptopW, baseT, baseD), shell, 0, baseT / 2, 0, laptop)
  add(new THREE.BoxGeometry(0.2, 0.002, 0.08), mat('#8db597'), 0, baseT + 0.001, 0.15, laptop)

  const keys = new Map<string, THREE.Mesh>()
  const keyMats: THREE.Material[] = []
  const pitch = 0.05
  const k = 0.042
  const keyRestY = baseT + 0.006
  const rowZ0 = -0.15
  const sideMat = mat('#fff8ec')
  const labelCanvases: { canvas: HTMLCanvasElement; label: string; tex: THREE.CanvasTexture }[] = []
  const crispTextures: THREE.Texture[] = []
  const keyTops = new Map<number, THREE.CanvasTexture>()
  const keyTopFor = (w: number) => {
    const width = Math.round(64 * (w / k))
    let tex = keyTops.get(width)
    if (tex) return tex
    const c = document.createElement('canvas')
    c.width = width
    c.height = 64
    const kc = c.getContext('2d')!
    kc.fillStyle = '#fff8ec'
    kc.fillRect(0, 0, width, 64)
    kc.strokeStyle = INK
    kc.lineWidth = 6
    kc.strokeRect(3, 3, width - 6, 58)
    tex = new THREE.CanvasTexture(c)
    tex.colorSpace = THREE.SRGBColorSpace
    disposables.push(tex)
    keyTops.set(width, tex)
    return tex
  }
  const makeKey = (keyId: string, label: string, w: number, x: number, z: number) => {
    const top = new THREE.MeshToonMaterial({ map: keyTopFor(w), gradientMap: ramp })
    keyMats.push(top)
    const mesh = new THREE.Mesh(geo(new THREE.BoxGeometry(w, 0.012, k)), [sideMat, sideMat, top, sideMat, sideMat, sideMat])
    mesh.position.set(x, keyRestY, z)
    mesh.castShadow = true
    mesh.receiveShadow = true
    mesh.userData.keyId = keyId
    laptop.add(mesh)
    keys.set(keyId, mesh)
    if (!label) return

    const canvas = document.createElement('canvas')
    canvas.width = Math.round(128 * (w / k))
    canvas.height = 128
    const tex = new THREE.CanvasTexture(canvas)
    tex.colorSpace = THREE.SRGBColorSpace
    tex.minFilter = THREE.LinearMipmapLinearFilter
    disposables.push(tex)
    crispTextures.push(tex)
    labelCanvases.push({ canvas, label, tex })
    const labelMat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, fog: false })
    keyMats.push(labelMat)
    const plane = new THREE.Mesh(geo(new THREE.PlaneGeometry(w, k)), labelMat)
    plane.rotation.x = -Math.PI / 2
    plane.position.y = 0.0062
    plane.layers.set(CRISP_LAYER)
    mesh.add(plane)
  }
  KEY_ROWS.forEach((row, r) => {
    const widths = row.keys.map((key) => (key === 'shift' ? k * 1.6 + 0.004 : k))
    const total = widths.reduce((a, b) => a + b, 0) + (pitch - k) * (row.keys.length - 1)
    let x = -total / 2 + row.indent * pitch * 0.5
    row.keys.forEach((key, i) => {
      makeKey(key, key === 'shift' ? '⇧' : key, widths[i], x + widths[i] / 2, rowZ0 + r * pitch)
      x += widths[i] + (pitch - k)
    })
  })
  makeKey('space', '', k * 6, 0, rowZ0 + KEY_ROWS.length * pitch)

  const drawLabels = () => {
    for (const { canvas, label, tex } of labelCanvases) {
      const c = canvas.getContext('2d')!
      c.clearRect(0, 0, canvas.width, canvas.height)
      c.fillStyle = INK
      c.font = `700 72px ${FONT}`
      c.textAlign = 'center'
      c.textBaseline = 'middle'
      c.fillText(label, canvas.width / 2, canvas.height / 2 + 4)
      tex.needsUpdate = true
    }
  }
  drawLabels()
  document.fonts.load(`700 72px ${FONT}`).then(drawLabels)

  const lidT = 0.014
  const lidH = laptopW * (LID_H / LID_W)
  const hinge = new THREE.Group()
  hinge.position.set(0, baseT, -baseD / 2 + 0.005)
  hinge.rotation.x = -0.2
  laptop.add(hinge)
  add(new THREE.BoxGeometry(laptopW, lidH, lidT), shell, 0, lidH / 2, 0, hinge)
  const screenW = laptopW * (SCREEN_W / LID_W)
  const screenH = lidH * (SCREEN_H / LID_H)
  const bezelBottom = lidH * (BEZEL / LID_H)
  add(new THREE.BoxGeometry(screenW + 0.012, screenH + 0.012, 0.002), mat(INK), 0, bezelBottom + screenH / 2, lidT / 2 + 0.001, hinge)

  const screenCanvas = document.createElement('canvas')
  screenCanvas.width = SCREEN_W * SCREEN_TEX_SCALE
  screenCanvas.height = SCREEN_H * SCREEN_TEX_SCALE
  const screenTexture = new THREE.CanvasTexture(screenCanvas)
  screenTexture.colorSpace = THREE.SRGBColorSpace
  screenTexture.minFilter = THREE.LinearMipmapLinearFilter
  disposables.push(screenTexture)
  crispTextures.push(screenTexture)
  const screenMat = new THREE.MeshBasicMaterial({ map: screenTexture, toneMapped: false, fog: false })
  disposables.push(screenMat)
  const screenMesh = new THREE.Mesh(geo(new THREE.PlaneGeometry(screenW, screenH)), screenMat)
  screenMesh.position.set(0, bezelBottom + screenH / 2, lidT / 2 + 0.003)
  screenMesh.layers.set(CRISP_LAYER)
  hinge.add(screenMesh)

  scene.updateMatrixWorld(true)
  const screenCenter = screenMesh.getWorldPosition(new THREE.Vector3())
  const screenNormal = new THREE.Vector3(0, 0, 1).applyQuaternion(screenMesh.getWorldQuaternion(new THREE.Quaternion()))
  const screenBottom = screenMesh.localToWorld(new THREE.Vector3(0, -screenH / 2, 0))
  const keyboardCenter = new THREE.Vector3(0, keyRestY, rowZ0 + (KEY_ROWS.length * pitch) / 2)

  return {
    scene,
    screenMesh,
    screenTexture,
    screenCanvas,
    crispTextures,
    keys,
    keyRestY,
    screenCenter,
    screenNormal,
    screenBottom,
    screenSize: { w: screenW, h: screenH },
    keyboardCenter,
    dispose: () => {
      disposables.forEach((d) => d.dispose())
      keyMats.forEach((m) => m.dispose())
    },
  }
}
