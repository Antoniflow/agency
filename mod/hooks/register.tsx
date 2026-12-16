import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register } from 'claude-code'

import type { Measure, Moment, Place, Snapshot, View } from '../types'
import { here } from './here'
import { paneTitle } from './name'
import { pane, type Actions } from './view'

// Agency beside the chat. Everything the pane shows comes from `agency.py pane state`, the same data the browser panel
// reads, and every click goes through `agency.py pane write`, which writes it as the browser panel does. The mod parses
// no Agency file itself.

export const PANE = 'agency'
const EMPTY_VIEW: View = { root: '', installed: null, snap: null, error: '', readAt: 0 }
const NO_MOMENT: Moment = { busy: false, other: '', confirm: '', said: '', isError: false }

// The same atoms are named wherever they are written: the engine's scan reads a state key only where it is spelled.
const placeA = atom({ plugin: 'agency', key: 'place' } as const, 'decide' as Place, { shape: 'place-1' })
const viewA = atom({ plugin: 'agency', key: 'view' } as const, EMPTY_VIEW, { shape: 'view-1' })
const measureA = atom({ plugin: 'agency', key: 'measure' } as const, null as Measure | null, { shape: 'measure-1' })
const momentA = atom({ plugin: 'agency', key: 'moment' } as const, NO_MOMENT, { shape: 'moment-1' })

const TICK_MS = 5_000
const IDLE_MS = 30_000
const MEASURE_MS = 5 * 60_000
const READ_TIMEOUT_MS = 20_000
const MEASURE_TIMEOUT_MS = 180_000

let locatedAt = ''
let isReading = false
let isMeasuring = false
let measuredAt = 0
let statusShown: string | undefined | null = null
let title = 'Agency'

async function rootOf($: EngineInterface, dir: string): Promise<string> {
  try {
    const ran = await $.process.run(['git', '-C', dir, 'rev-parse', '--show-toplevel'], { timeoutMs: 5_000 })
    const top = ran.stdout.trim()
    if (ran.exitCode === 0 && top) return top
  } catch {
    // Not a git repository, or no git: the folder itself.
  }
  return dir
}

// The main checkout of the repository, the same from every work folder (git worktree) of it, so the title names the
// project and not the work folder. A bare or unusual layout falls back to the work folder's own top.
async function mainOf($: EngineInterface, dir: string, root: string): Promise<string> {
  try {
    const ran = await $.process.run(['git', '-C', dir, 'rev-parse', '--path-format=absolute', '--git-common-dir'], { timeoutMs: 5_000 })
    const common = ran.stdout.trim()
    if (ran.exitCode === 0 && common.endsWith('/.git')) return common.slice(0, -'/.git'.length)
  } catch {
    // No git, or an old one: the work folder's top.
  }
  return root
}

// Where the open project keeps Agency. The session's folder is read on every refresh, open and click; git is asked
// again only when that folder changed, or while Agency is not found there yet.
async function locate($: EngineInterface): Promise<View> {
  const dir = await here($)
  const known = await read($, viewA)
  if (dir === locatedAt && known.installed === true) return known
  const root = await rootOf($, dir)
  const was = title
  title = paneTitle(await mainOf($, dir, root))
  const installed = await $.fs.exists(`${root}/.agency/agency.py`)
  locatedAt = dir
  const moved = known.root !== '' && known.root !== root
  if (moved) {
    // Another project: nothing of the last one stays on screen, and its measures are read again.
    measuredAt = 0
    await update($, measureA, () => null)
    await update($, momentA, () => NO_MOMENT)
  }
  // An open pane takes the new title in place; a pane the person closed stays closed.
  if (title !== was && (await isShown($))) void $.ui.open({ id: PANE, title })
  return update($, viewA, v => (v.root === root && v.installed === installed ? v : { ...EMPTY_VIEW, root, installed }))
}

function tool($: EngineInterface, root: string, args: string[], options: { stdin?: string; timeoutMs: number }) {
  return $.process.run(['python3', `${root}/.agency/agency.py`, '--root', root, 'pane', ...args], { cwd: root, ...options })
}

const failure = (stdout: string, stderr: string, code: number) =>
  (stderr.trim() || stdout.trim() || `agency.py stopped with exit ${code}.`).split('\n').slice(-3).join(' ')

function setStatus($: EngineInterface, snap: Snapshot | null) {
  const open = snap?.queue.open.length ?? 0
  const text = open > 0 ? `Agency · ${open} to decide` : undefined
  if (text === statusShown) return
  statusShown = text
  $.ui.status(text)
}

// The light state: the queue, the projects, the teams' files. Cheap enough to read every few seconds.
async function refresh($: EngineInterface) {
  if (isReading) return
  isReading = true
  try {
    const v = await locate($)
    if (!v.installed) return
    const ran = await tool($, v.root, ['state'], { timeoutMs: READ_TIMEOUT_MS })
    if (ran.exitCode !== 0) {
      const error = failure(ran.stdout, ran.stderr, ran.exitCode)
      await update($, viewA, x => (x.error === error ? x : { ...x, error }))
      return
    }
    const snap = JSON.parse(ran.stdout) as Snapshot
    const at = await $.clock.now()
    const same = (a: Snapshot | null) => a !== null && JSON.stringify({ ...a, now: 0 }) === JSON.stringify({ ...snap, now: 0 })
    await update($, viewA, x => (same(x.snap) && !x.error ? { ...x, readAt: at } : { ...x, snap, error: '', readAt: at }))
    setStatus($, snap)
  } catch (err) {
    const error = `The pane cannot read Agency: ${err instanceof Error ? err.message : String(err)}`
    await update($, viewA, x => (x.error === error ? x : { ...x, error }))
  } finally {
    isReading = false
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
    if (ran.exitCode !== 0) return
    const snap = JSON.parse(ran.stdout) as Snapshot
    await update($, measureA, () => ({ team: snap.team, results: snap.results, readAt: snap.now }))
  } catch {
    // The light state still shows the teams; the next round tries again.
  } finally {
    isMeasuring = false
  }
}

async function isShown($: EngineInterface) {
  try {
    return (await $.ui.panes()).some(p => p.id === PANE)
  } catch {
    return false
  }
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
    await $.command.register({ name: 'agency', description: 'Open Agency beside the chat: in progress, to decide, teams, learning' })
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
