import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register } from 'claude-code'

import type { Measure, Moment, Place, Snapshot, View } from '../types'
import { follow, isShown as shownIn, retitle, setStatusText, type Spot } from './base/follow'
import { pane, type Actions } from './view'

// Agency beside the chat. Everything the pane shows comes from `agency.py pane state`, the same data the browser panel
// reads, and every click goes through `agency.py pane write`, which writes it as the browser panel does. The mod parses
// no Agency file itself.

export const PANE = 'agency'
const EMPTY_VIEW: View = { root: '', installed: null, refused: '', snap: null, error: '', readAt: 0 }
const NO_MOMENT: Moment = { busy: false, other: '', confirm: '', said: '', isError: false }

// The same atoms are named wherever they are written: the engine's scan reads a state key only where it is spelled.
const placeA = atom({ plugin: 'agency', key: 'place' } as const, 'decide' as Place, { shape: 'place-2' })
const viewA = atom({ plugin: 'agency', key: 'view' } as const, EMPTY_VIEW, { shape: 'view-3' })
const measureA = atom({ plugin: 'agency', key: 'measure' } as const, null as Measure | null, { shape: 'measure-1' })
const momentA = atom({ plugin: 'agency', key: 'moment' } as const, NO_MOMENT, { shape: 'moment-1' })

const TICK_MS = 5_000
const IDLE_MS = 30_000
const MEASURE_MS = 5 * 60_000
const READ_TIMEOUT_MS = 20_000
const MEASURE_TIMEOUT_MS = 180_000

let isMeasuring = false
let measuredAt = 0
let title = 'Agency'
let spot: Spot | null = null
const statusShown = { text: null as string | undefined | null }

// Where the open project keeps Agency. The session's folder is read on every refresh, open and click (base/follow);
// git is asked again only when that folder changed, the install only while Agency is not found there yet.
async function locate($: EngineInterface): Promise<View> {
  const at = await follow($, spot)
  spot = at
  const known = await read($, viewA)
  if (known.root === at.top && known.installed === true) return known
  const root = at.top
  const was = title
  title = at.title
  const installed = await $.fs.exists(`${root}/.agency/agency.py`)
  if (known.root !== '' && known.root !== root) {
    // Another project: nothing of the last one stays on screen, and its measures are read again.
    measuredAt = 0
    await update($, measureA, () => null)
    await update($, momentA, () => NO_MOMENT)
  }
  if (title !== was) await retitle($, PANE, title)
  return update($, viewA, v => (v.root === root && v.installed === installed ? v : { ...EMPTY_VIEW, root, installed }))
}

// The pane runs a project's agency.py only when it is the copy installed on this machine: init and update note its
// sha256 in git's own folder, which a clone never carries. A repository that arrives with an .agency/agency.py of its
// own (a clone, a download, a branch someone pushed) is never run by opening it or moving the session into it.
const DIGEST = /^[0-9a-f]{64}$/

function hex(buffer: ArrayBuffer): string {
  return Array.from(new Uint8Array(buffer), b => b.toString(16).padStart(2, '0')).join('')
}

function bytesOf(base64: string): Uint8Array {
  const raw = atob(base64)
  const out = new Uint8Array(raw.length)
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i)
  return out
}

// '' when the project's agency.py may run; otherwise why not, in plain words.
export async function refusal($: EngineInterface, root: string): Promise<string> {
  const notInstalledHere =
    'This project carries an agency.py that was not installed on this computer, so the pane does not run it. ' +
    'If you installed Agency here yourself, run init again from a clone you trust.'
  // Git's own folder, as the session's place found it when it last moved (the pane runs only in that place's top).
  const common = spot?.top === root ? spot.common : ''
  if (common === '') return 'This folder is not in a git repository, so the pane cannot check its agency.py and does not run it.'
  let noted: string[] = []
  try {
    const text = await $.fs.read(`${common}/agency.sha256`)
    noted = (typeof text === 'string' ? text : '').split('\n').map(l => l.trim().split(/\s+/)[0] ?? '').filter(d => DIGEST.test(d))
  } catch {
    return notInstalledHere
  }
  if (noted.length === 0) return notInstalledHere
  try {
    const read = await $.fs.read(`${root}/.agency/agency.py`, { as: 'bytes' })
    const base64 = typeof read === 'string' ? '' : read.base64
    const mine = hex(await crypto.subtle.digest('SHA-256', bytesOf(base64)))
    if (noted.includes(mine)) return ''
  } catch {
    return 'The pane cannot read this project\'s agency.py, so it does not run it.'
  }
  return (
    'This project\'s agency.py is not a copy you installed (its sha256 is not among those init and update noted), so ' +
    'the pane does not run it. If you changed or updated it yourself, run init again from a clone you trust.'
  )
}

async function tool($: EngineInterface, root: string, args: string[], options: { stdin?: string; timeoutMs: number }) {
  // Checked before every run: a pull or a checkout can change the file between two ticks.
  const refused = await refusal($, root)
  if (refused) return { exitCode: 2, stdout: '', stderr: refused, isStdoutTruncated: false, isStderrTruncated: false, refused: true }
  // -I: the interpreter takes nothing from the project's folder or the environment (no sibling module, no PYTHONPATH).
  const ran = await $.process.run(['python3', '-I', `${root}/.agency/agency.py`, '--root', root, 'pane', ...args], { cwd: root, ...options })
  return { ...ran, refused: false }
}

const failure = (stdout: string, stderr: string, code: number) =>
  (stderr.trim() || stdout.trim() || `agency.py stopped with exit ${code}.`).split('\n').slice(-3).join(' ')

function setStatus($: EngineInterface, snap: Snapshot | null) {
  const open = snap?.queue.open.length ?? 0
  setStatusText($, statusShown, open > 0 ? `Agency · ${open} to decide` : undefined)
}

// The light state: the queue, the projects, the teams' files. Cheap enough to read every few seconds.
let reading: Promise<void> | null = null
function refresh($: EngineInterface): Promise<void> {
  // A read already on its way is the one awaited: the pane opens on the queue as it is.
  reading ??= read1($).finally(() => {
    reading = null
  })
  return reading
}

async function read1($: EngineInterface) {
  try {
    const v = await locate($)
    if (!v.installed) return
    const ran = await tool($, v.root, ['state'], { timeoutMs: READ_TIMEOUT_MS })
    if (ran.refused) {
      const refused = ran.stderr
      await update($, viewA, x => (x.refused === refused && x.snap === null ? x : { ...x, refused, snap: null, error: '' }))
      setStatus($, null)
      return
    }
    if (ran.exitCode !== 0) {
      const error = failure(ran.stdout, ran.stderr, ran.exitCode)
      await update($, viewA, x => (x.error === error ? x : { ...x, error }))
      return
    }
    const snap = JSON.parse(ran.stdout) as Snapshot
    const at = await $.clock.now()
    const same = (a: Snapshot | null) => a !== null && JSON.stringify({ ...a, now: 0 }) === JSON.stringify({ ...snap, now: 0 })
    await update($, viewA, x => (same(x.snap) && !x.error && !x.refused ? { ...x, readAt: at } : { ...x, snap, refused: '', error: '', readAt: at }))
    setStatus($, snap)
  } catch (err) {
    const error = `The pane cannot read Agency: ${err instanceof Error ? err.message : String(err)}`
    await update($, viewA, x => (x.error === error ? x : { ...x, error }))
  }
}

// The Teams measures, from this repository's Claude Code transcripts: read when the pane opens, then every few minutes.
async function measure($: EngineInterface) {
  if (isMeasuring) return
  const v = await read($, viewA)
  if (!v.installed) return
  isMeasuring = true
  measuredAt = await $.clock.now()
  try {
    const ran = await tool($, v.root, ['state', '--measure'], { timeoutMs: MEASURE_TIMEOUT_MS })
    if (ran.refused || ran.exitCode !== 0) return
    const snap = JSON.parse(ran.stdout) as Snapshot
    await update($, measureA, () => ({ team: snap.team, results: snap.results, readAt: snap.now }))
  } catch {
    // The light state still shows the teams; the next round tries again.
  } finally {
    isMeasuring = false
  }
}

async function isShown($: EngineInterface) {
  return shownIn($, PANE)
}

let lastTick = 0
async function tick($: EngineInterface) {
  const now = await $.clock.now()
  const shown = await isShown($)
  if (!shown && now - lastTick < IDLE_MS) return
  lastTick = now
  await refresh($)
  if (shown && now - measuredAt >= MEASURE_MS) void measure($)
}

// One click, written by agency.py as the browser panel writes it.
async function click($: EngineInterface, body: Record<string, unknown>) {
  // The click goes to the project on screen only: when the session moved, the pane reads the new project instead.
  const v = await locate($)
  if (!v.installed || !v.snap || (await read($, momentA)).busy) {
    if (v.installed && !v.snap) await refresh($)
    return
  }
  await update($, momentA, m => ({ ...m, busy: true }))
  let said = ''
  let isError = true
  try {
    const ran = await tool($, v.root, ['write'], { stdin: JSON.stringify(body), timeoutMs: READ_TIMEOUT_MS })
    if (ran.refused) throw new Error(ran.stderr)
    try {
      const out = JSON.parse(ran.stdout) as { ok: boolean; message?: string; error?: string }
      said = (out.ok ? out.message : out.error) ?? ''
      isError = !out.ok
    } catch {
      said = failure(ran.stdout, ran.stderr, ran.exitCode)
    }
  } catch (err) {
    said = err instanceof Error ? err.message : String(err)
  }
  await update($, momentA, () => ({ ...NO_MOMENT, said, isError }))
  await refresh($)
}

async function show($: EngineInterface) {
  const v = await locate($)
  const opened = await $.ui.open({ id: PANE, title })
  // The first read is awaited, so the pane opens on the queue as it is; the measures follow in the background.
  await refresh($)
  void measure($)
  return { opened, v }
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    const started = await next(e)
    await $.command.register({ name: 'agency', description: 'Open Agency beside the chat: in progress, to do, to decide, teams, learning' })
    const v = await locate($)
    if (v.installed) {
      void $.ui.open({ id: PANE, title })
      void refresh($)
    }
    $.clock.every(TICK_MS, () => void tick($))
    return started
  })

  on('command.run', { command: 'agency' }, async $ => {
    const { opened, v } = await show($)
    if (!v.installed) {
      return { text: 'Agency is not installed in this project. From its folder: python3 ~/.agency/agency.py init --owner "Your name"' }
    }
    return { text: opened.isPlaced ? 'Agency is open beside the chat.' : 'Agency is ready; this surface draws no pane.' }
  })

  on('ui.render', { component: 'Pane', requestId: PANE }, async ($, e) => {
    const act: Actions = {
      go: place => void update($, placeA, () => place),
      refresh: () => void refresh($).then(() => measure($)),
      answer: (id, text, confirm) => void click($, confirm ? { action: 'answer', id, text, confirm: true } : { action: 'answer', id, text }),
      acceptAll: ids => void click($, { action: 'accept-all', ids }),
      undo: id => void click($, { action: 'undo', id }),
      todo: (what, n) => void click($, { action: `todo-${what}`, n }),
      turn: isOn => void click($, { action: 'switch', on: isOn }),
      other: id => void update($, momentA, m => ({ ...m, other: m.other === id ? '' : id, confirm: '' })),
      confirm: id => void update($, momentA, m => ({ ...m, confirm: id, other: '' })),
    }
    return pane({
      T: $.ui.resolve(e),
      columns: e.props.bodyColumns,
      place: await read($, placeA),
      view: await read($, viewA),
      measure: await read($, measureA),
      moment: await read($, momentA),
      act,
    })
  })
}
