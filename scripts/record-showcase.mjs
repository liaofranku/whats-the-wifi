// Records docs/showcase.gif by playing four cherry-picked customers in the 3D style.
// Needs the dev server running (npm run dev), Chrome, and ffmpeg.
//   CHROME_PATH=/path/to/chrome npm run record:gif
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import puppeteer from 'puppeteer-core'

const W = 1280
const H = 800
const FPS = 15
const PLAYBACK_SPEED = 1.25
const STEP = 1000 / FPS
const URL = process.env.APP_URL ?? 'http://127.0.0.1:4317/'
const GIF = path.resolve('docs/showcase.gif')
const OUT = fs.mkdtempSync(path.join(os.tmpdir(), 'wifi-gif-'))

const browser = await puppeteer.launch({
  executablePath: process.env.CHROME_PATH ?? '/usr/local/bin/google-chrome',
  args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
})
const page = await browser.newPage()
await page.setViewport({ width: W, height: H })
const errors = []
page.on('pageerror', (e) => errors.push(e.message))

await page.evaluateOnNewDocument(() => {
  // Virtual clock: once enabled, performance.now, rAF and setTimeout only move when __advance is called.
  const realNow = performance.now.bind(performance)
  const realRaf = window.requestAnimationFrame.bind(window)
  const realCaf = window.cancelAnimationFrame.bind(window)
  const realSet = window.setTimeout.bind(window)
  const realClear = window.clearTimeout.bind(window)
  let virtual = false
  let vnow = 0
  let nextId = 1e6
  const rafs = new Map()
  const timers = new Map()
  const hooks = []
  performance.now = () => (virtual ? vnow : realNow())
  window.requestAnimationFrame = (cb) => {
    if (!virtual) return realRaf(cb)
    const id = nextId++
    rafs.set(id, cb)
    return id
  }
  window.cancelAnimationFrame = (id) => (rafs.has(id) ? rafs.delete(id) : realCaf(id))
  window.setTimeout = (cb, ms = 0, ...args) => {
    if (!virtual || typeof cb !== 'function') return realSet(cb, ms, ...args)
    const id = nextId++
    timers.set(id, { at: vnow + Math.max(0, ms), cb: () => cb(...args) })
    return id
  }
  window.clearTimeout = (id) => (timers.has(id) ? timers.delete(id) : realClear(id))
  window.__virtual = () => {
    vnow = realNow()
    virtual = true
  }
  window.__onFrame = (fn) => hooks.push(fn)
  window.__advance = (ms) => {
    const end = vnow + ms
    for (;;) {
      let due = null
      for (const [id, t] of timers) if (t.at <= end && (!due || t.at < due[1].at)) due = [id, t]
      if (!due) break
      timers.delete(due[0])
      vnow = Math.max(vnow, due[1].at)
      due[1].cb()
    }
    vnow = end
    const batch = [...rafs.values()]
    rafs.clear()
    batch.forEach((cb) => cb(vnow))
    hooks.forEach((fn) => fn(vnow))
  }

  // Visible cursor: arrow normally, closed hand while pressed, ring on each press (driven by the clock).
  window.addEventListener('DOMContentLoaded', () => {
    const style = document.createElement('style')
    style.textContent = `
      #__cur{position:fixed;left:0;top:0;z-index:2147483647;pointer-events:none}
      #__cur svg{position:absolute;left:0;top:0;filter:drop-shadow(0 2px 2px rgba(0,0,0,.35))}
      #__cur .hand{display:none;left:-12px;top:-10px}
      #__cur.down .arrow{display:none} #__cur.down .hand{display:block}
      .__ring{position:fixed;z-index:2147483646;pointer-events:none;width:46px;height:46px;margin:-23px 0 0 -23px;border-radius:50%;
        border:3px solid #fff;box-shadow:0 0 0 2px rgba(90,62,43,.6)}`
    document.head.appendChild(style)
    const c = document.createElement('div')
    c.id = '__cur'
    c.innerHTML = `
      <svg class="arrow" width="28" height="32" viewBox="0 0 26 30"><path d="M2 2 L2 24 L8 18.5 L12.5 28 L16.5 26.2 L12 17 L20 17 Z" fill="#fff" stroke="#2b2118" stroke-width="2" stroke-linejoin="round"/></svg>
      <svg class="hand" width="36" height="36" viewBox="0 0 34 34"><path d="M9 14 v-2.5 a2.5 2.5 0 0 1 5 0 v-1 a2.5 2.5 0 0 1 5 0 v1 a2.5 2.5 0 0 1 5 0 v2 a2.5 2.5 0 0 1 5 0 v7 c0 6 -4 10 -10 10 h-2 c-5 0 -8 -3 -10 -7 l-2.5 -5 a2.3 2.3 0 0 1 4 -2.3 Z" fill="#fff" stroke="#2b2118" stroke-width="2" stroke-linejoin="round"/></svg>`
    document.body.appendChild(c)
    const rings = []
    const move = (e) => (c.style.transform = `translate(${e.clientX}px, ${e.clientY}px)`)
    window.addEventListener('pointermove', move, true)
    window.addEventListener('pointerdown', (e) => {
      move(e)
      c.classList.add('down')
      const r = document.createElement('div')
      r.className = '__ring'
      r.style.left = `${e.clientX}px`
      r.style.top = `${e.clientY}px`
      document.body.appendChild(r)
      rings.push({ el: r, start: performance.now() })
    }, true)
    window.addEventListener('pointerup', () => c.classList.remove('down'), true)
    window.__onFrame((now) => {
      for (let i = rings.length - 1; i >= 0; i--) {
        const p = (now - rings[i].start) / 450
        if (p >= 1) {
          rings[i].el.remove()
          rings.splice(i, 1)
          continue
        }
        rings[i].el.style.transform = `scale(${0.35 + 0.8 * p})`
        rings[i].el.style.opacity = String(1 - p)
      }
    })
  })
})

await page.goto(URL, { waitUntil: 'networkidle0' })
await page.evaluate(() => document.fonts.ready)
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const cdp = await page.createCDPSession()

let recording = false
let n = 0
async function frame() {
  await page.evaluate((ms) => window.__advance(ms), STEP)
  await sleep(8)
  if (!recording) return
  const { data } = await cdp.send('Page.captureScreenshot', { format: 'jpeg', quality: 92 })
  fs.writeFileSync(`${OUT}/f${String(n++).padStart(4, '0')}.jpg`, Buffer.from(data, 'base64'))
}
const wait = async (ms) => {
  for (let i = 0; i < Math.round(ms / STEP); i++) await frame()
}

let mouse = { x: W * 0.64, y: H * 0.8 }
await page.mouse.move(mouse.x, mouse.y)
const rand = (a, b) => a + Math.random() * (b - a)
async function moveTo(to, ms = 330) {
  const from = { ...mouse }
  const dx = to.x - from.x
  const dy = to.y - from.y
  const bend = rand(-0.16, 0.16)
  const ctrl = { x: from.x + dx / 2 - dy * bend, y: from.y + dy / 2 + dx * bend }
  const steps = Math.max(2, Math.round(ms / STEP))
  for (let i = 1; i <= steps; i++) {
    const t = 0.5 - Math.cos((Math.PI * i) / steps) / 2
    await page.mouse.move((1 - t) ** 2 * from.x + 2 * (1 - t) * t * ctrl.x + t * t * to.x, (1 - t) ** 2 * from.y + 2 * (1 - t) * t * ctrl.y + t * t * to.y)
    await frame()
  }
  mouse = { ...to }
}
async function click(p, ms) {
  await moveTo(p, ms)
  await wait(rand(60, 130))
  await page.mouse.down()
  await frame()
  await page.mouse.up()
  await frame()
}
async function dragTo(from, to, ms = 470) {
  await moveTo(from)
  await wait(rand(70, 140))
  await page.mouse.down()
  await wait(100)
  await moveTo({ x: to.x + rand(-7, 7), y: to.y + rand(-5, 7) }, ms)
  await moveTo(to, 130)
  await wait(70)
  await page.mouse.up()
  await frame()
}

const tiles = () => page.evaluate(() => window.__three.tiles())
const toClient = (x, y) => page.evaluate((x, y) => window.__three.screenToClient(x, y), x, y)
const face = (t, dx = 0, dy = 0) => toClient(t.x - (t.dial ? 9 * t.scale : 0) + dx, t.y + dy)
const dialBottom = (t) => toClient(t.x + 27 * t.scale, t.y + 16 * t.scale)
const enterBtn = () => toClient(1300 + rand(-20, 20), 450 + rand(-10, 10))
const key = (id) => page.evaluate((id) => window.__three.keyToClient(id), id)
const start = async (d, c) => {
  await page.evaluate((d, c) => window.__startRound(d, c), d, c)
  await sleep(30)
}

await page.evaluate(() => window.__virtual())
await start(0, 0)
await wait(900)
recording = true
await wait(300)

// Theo: "knightshift", a homophone. Drag the k out of the box.
let t = await tiles()
await dragTo(await face(t[0]), await face(t[0], rand(-40, -20), 240))
await wait(150)
await click(await enterBtn())
await wait(650)

// Walt: "c0ff3eshop", lookalike digits. Roll each dial once.
await start(2, 1)
await wait(450)
t = await tiles()
await click(await dialBottom(t[1]))
await wait(150)
await click(await dialBottom(t[4]))
await wait(180)
await click(await enterBtn())
await wait(650)

// Marcus: "nightshfit", swapped letters. The first drop is not quite far enough.
await start(0, 2)
await wait(450)
t = await tiles()
const [f, i] = [t[7], t[8]]
await dragTo(await face(f), await face({ ...i, dial: false }, -26, -30))
await wait(150)
await click(await enterBtn())
await wait(600)
t = await tiles()
const f2 = t.find((x) => x.id === f.id)
const i2 = t.find((x) => x.id === i.id)
await dragTo(await face(f2), await face({ ...i2, dial: false }, 46, 14), 380)
await wait(120)
await click(await enterBtn())
await wait(650)

// Jules: "cofeeshop", a missing letter. Look down, type f, look up, slot it in.
await start(2, 3)
await wait(450)
await click({ x: W * 0.5 + rand(-70, 70), y: H - 36 })
await wait(600)
await click(await key('f'), 380)
await wait(220)
await click({ x: W * 0.5 + rand(-90, 90), y: 220 })
await wait(600)
t = await tiles()
const typed = t.find((x) => !x.dial && x.char === 'f')
const mid = { x: (t[2].x + t[3].x) / 2, y: t[2].y, dial: false }
await dragTo(await face(typed), await face(mid, -2, -18), 520)
await wait(150)
await click(await enterBtn())
await wait(1000)

await browser.close()
if (errors.length) throw new Error(`Page errors while recording: ${errors.join('; ')}`)

execFileSync('ffmpeg', [
  '-loglevel', 'error', '-y',
  '-framerate', String(FPS * PLAYBACK_SPEED),
  '-i', path.join(OUT, 'f%04d.jpg'),
  '-vf', `fps=${FPS},scale=960:-1:flags=lanczos,split[a][b];[a]palettegen=max_colors=200:stats_mode=full[p];[b][p]paletteuse=dither=sierra2_4a`,
  '-loop', '0',
  GIF,
])
fs.rmSync(OUT, { recursive: true, force: true })
console.log(`Wrote ${GIF}: ${(n / FPS / PLAYBACK_SPEED).toFixed(1)} s, ${(fs.statSync(GIF).size / 1e6).toFixed(1)} MB`)
