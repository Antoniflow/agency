import { busy, native, onScreen, prefersReduced, vclock } from './install'
import type { ComponentType } from 'react'
import { createRoot } from 'react-dom/client'
import { byId, COMPACT, COMPACT_BELOW, FILM_TALL, FILM_WIDE, META, WIDE, type Meta } from './meta'
import { STAGE, VIEW } from './shared'
import Ladder from './ladder'
import Queue from './queue'
import Autonomy from './autonomy'
import Guard from './guard'
import Team from './team'
import Disk from './disk'
import Upkeep from './upkeep'
import Library from './library'
import './demos.css'

// The driver of site/demos/stage.html. One scene per page, in one of two modes:
//
//   stage.html?demo=<id>&embed=1       the scene alone, sized to the frame; the launch page drives it by postMessage
//   stage.html?film=<id>&w=1920&h=1080  one scene full bleed with its title, hint and readout, for the film
//
// Either way the page exposes window.agencyDemos[<id>]: duration and marks in seconds, seek(seconds) (a Promise, the
// same frame every time), play(), pause(), replay(), state(). window.agencyDemosReady resolves once the scene is up.

const SCENES: Record<string, ComponentType> = { team: Team, ladder: Ladder, queue: Queue, autonomy: Autonomy, disk: Disk, upkeep: Upkeep, library: Library, guard: Guard }
const FRAME = 1000 / 60

const params = new URLSearchParams(location.search)
const filmId = params.get('film')
const id = filmId && SCENES[filmId] ? filmId : params.get('demo') && SCENES[params.get('demo')!] ? params.get('demo')! : 'ladder'
const meta = byId(id) as Meta
const Scene = SCENES[id]
const film = !!filmId
const reduced = !film && prefersReduced

// ---------------------------------------------------------------- the page

const main = document.getElementById('stage') as HTMLElement
document.body.classList.add(film ? 'film-mode' : 'embed-mode')
let readoutEl: HTMLElement | null = null
let stageBox: HTMLElement
if (film) {
  const fw = Math.max(320, Number(params.get('w')) || 1920)
  const fh = Math.max(320, Number(params.get('h')) || 1080)
  document.body.classList.add(fh > fw ? 'film-tall' : 'film-wide')
  document.documentElement.style.setProperty('--fw', `${fw}px`)
  document.documentElement.style.setProperty('--fh', `${fh}px`)
  main.innerHTML = ''
  const head = el('div', 'film-head')
  head.append(el('p', 'film-n', `${meta.n} · Agency`), el('p', 'film-title', meta.title), el('p', 'film-hint', meta.hint))
  stageBox = el('div', 'film-stage')
  readoutEl = el('p', 'film-readout')
  main.append(head, stageBox, readoutEl)
} else {
  stageBox = el('div', 'embed-stage')
  main.append(stageBox)
}

function el(tag: string, cls: string, text?: string) {
  const e = document.createElement(tag)
  e.className = cls
  if (text != null) e.textContent = text
  return e
}

// The scene is drawn at its design size and scaled to its box; the kit aims the cursor through the scale.
const filmSize = film ? (document.body.classList.contains('film-tall') ? FILM_TALL : FILM_WIDE) : null
if (filmSize) STAGE.compact = { below: COMPACT_BELOW, ...filmSize }
const sizes = { wide: WIDE, compact: filmSize ?? COMPACT }
const layoutFor = (): 'wide' | 'compact' => (film || innerWidth < COMPACT_BELOW ? 'compact' : 'wide')
let layout = layoutFor()
const frame = el('div', 'agd-frame')
const holder = el('div', 'agd-holder')
holder.append(frame)
stageBox.append(holder)
const root = createRoot(frame)

function fit() {
  const d = sizes[layout]
  const w = stageBox.clientWidth || d.width
  const h = film ? stageBox.clientHeight || d.height : Infinity
  const k = Math.min(w / d.width, h / d.height)
  frame.style.width = `${d.width}px`
  frame.style.transform = `scale(${k})`
  holder.style.width = `${d.width * k}px`
  holder.style.height = `${d.height * k}px`
}

// ---------------------------------------------------------------- time

let key = 0
let t0: number | null = null
;(window as unknown as { __agdBegin: (t: number) => void }).__agdBegin = (t) => {
  t0 = t
}
const sceneMs = () => (t0 == null ? 0 : vclock.now() - t0)
let playing = false
let stopAt: number | null = null
let onGrid = true
let ended = false

function render() {
  VIEW.compact = layout === 'compact'
  root.render(<Scene key={`${layout}-${key}`} />)
}

const PREROLL = 40 // frames, before the scene's clock starts
async function mount() {
  await moveDone
  t0 = null
  onScreen.hold = true
  key++
  render()
  await vclock.settle()
  busy.now = true
  for (let i = 0; i < PREROLL; i++) await vclock.advance(FRAME)
  busy.now = false
  onScreen.release()
  for (let i = 0; i < 400 && t0 == null; i++) await vclock.settle()
  await vclock.settle()
  onGrid = true
  ended = false
}

let chain: Promise<unknown> = Promise.resolve()
/** One clock operation at a time: a seek waits for the step before it. */
const serial = <T,>(fn: () => Promise<T>) => {
  const run = chain.then(fn, fn)
  chain = run.catch(() => undefined)
  return run
}

async function stepTo(ms: number) {
  await moveDone
  busy.now = true
  try {
    while (sceneMs() < ms - 0.01) await vclock.advance(Math.min(FRAME, ms - sceneMs()))
  } finally {
    busy.now = false
  }
}

/** The exact frame at `seconds`: from the start, or onward from a frame reached the same way. */
function seek(seconds: number) {
  return serial(async () => {
    playing = false
    stopAt = null
    const ms = Math.round(Math.max(0, Math.min(meta.duration, seconds * 1000)) / FRAME) * FRAME
    // Under reduced motion the way to the frame is never shown, only the frame
    if (reduced) holder.style.visibility = 'hidden'
    if (t0 == null || !onGrid || ms < sceneMs() - 0.01) await mount()
    await stepTo(ms)
    holder.style.visibility = ''
    onGrid = true
    ended = sceneMs() >= meta.duration - FRAME
    report()
    // Resolve once the browser has painted the frame, so a capture taken right after sees it whole
    await new Promise<void>((r) => native.raf(() => native.raf(() => r())))
  })
}

function play(until?: number) {
  if (reduced) return report()
  if (ended || sceneMs() >= meta.duration - FRAME) return replay(until)
  playing = true
  stopAt = until == null ? null : until
  report()
}

function pause() {
  playing = false
  stopAt = null
  report()
}

function replay(until?: number) {
  return serial(async () => {
    playing = false
    await mount()
    playing = true
    stopAt = until == null ? null : until
    report()
  })
}

let last = native.now()
let moving = false
let moveDone: Promise<unknown> = Promise.resolve()
function loop() {
  native.raf(loop)
  const now = native.now()
  const dt = Math.min(64, now - last)
  last = now
  if (!playing || moving) return
  const limit = Math.min(meta.duration, stopAt ?? meta.duration)
  const d = Math.min(dt, limit - sceneMs())
  moving = true
  busy.now = true
  moveDone = vclock
    .advance(Math.max(0.001, d))
    .then(() => {
      onGrid = false
      if (sceneMs() >= limit - 0.5) {
        playing = false
        stopAt = null
        ended = sceneMs() >= meta.duration - 0.5
      }
      report()
    })
    .finally(() => {
      moving = false
      busy.now = false
    })
}

// ---------------------------------------------------------------- what the page reads

function beatAt(ms: number) {
  let i = 0
  meta.beats.forEach((b, j) => {
    if (ms >= b.at) i = j
  })
  return i
}

function state() {
  const ms = sceneMs()
  return { id, t: ms / 1000, duration: meta.duration / 1000, step: beatAt(ms), steps: meta.beats.length, playing, ended, reduced }
}

let lastSent = ''
function report() {
  const s = state()
  if (readoutEl) readoutEl.textContent = meta.beats[s.step].readout
  if (!film && parent !== window) {
    const msg = JSON.stringify(s)
    if (msg !== lastSent) {
      lastSent = msg
      parent.postMessage({ agd: 'state', ...s }, '*')
    }
  }
  return Promise.resolve()
}

const api = {
  id,
  duration: meta.duration / 1000,
  marks: meta.beats.map((b) => ({ t: b.at / 1000, readout: b.readout })),
  seek,
  play: () => play(),
  pause,
  replay: () => replay(),
  state,
}
const host = window as unknown as Record<string, unknown>
host.agencyDemos = { [id]: api }
host.agencyDemoDefs = META.map((m) => ({ id: m.id, title: m.title, hint: m.hint, duration: m.duration / 1000, marks: m.beats.map((b) => ({ t: b.at / 1000, readout: b.readout })) }))

// The launch page's controls, by message. Only the page that framed this one is listened to.
addEventListener('message', (e) => {
  if (e.source !== parent || !e.data || e.data.agd !== 'cmd') return
  const { cmd, t, until } = e.data as { cmd: string; t?: number; until?: number }
  if (cmd === 'play') play(until == null ? undefined : until * 1000)
  else if (cmd === 'pause') pause()
  else if (cmd === 'replay') replay(until == null ? undefined : until * 1000)
  else if (cmd === 'seek') void seek(t ?? 0)
  else if (cmd === 'step') {
    // Play one step: from the given time to the next mark
    void seek(t ?? 0).then(() => play(until == null ? undefined : until * 1000))
  } else if (cmd === 'state') report()
})

fit()
addEventListener('resize', () => {
  const next = layoutFor()
  fit()
  if (next !== layout) {
    layout = next
    fit()
    void serial(async () => {
      const at = sceneMs()
      const was = playing
      playing = false
      await mount()
      await stepTo(Math.round(at / FRAME) * FRAME)
      playing = was
      report()
    })
  }
})

host.agencyDemosReady = serial(async () => {
  if (reduced) holder.style.visibility = 'hidden'
  await mount()
  // Reduced motion opens on the last frame, reached out of sight
  if (reduced) {
    await stepTo(meta.duration)
    ended = true
    holder.style.visibility = ''
  } else if (film) await stepTo(0)
  report()
  native.raf(loop)
  return api
})
