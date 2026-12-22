import type { On } from 'claude-code'
import { expect, mock, test, type Engine } from 'claude-code/testing'

import { displayName, paneTitle } from '../hooks/base/project'

// Nothing sits beneath the mod: each hook here stands for the engine, and a small fake of `agency.py pane` stands for
// the tool, answering `pane state` with a snapshot and recording each `pane write` it is handed.

const ROOT = '/work/shop'
const PANE = {
  plugin: 'agency',
  component: 'Pane',
  requestId: 'agency',
  props: {
    title: 'Agency',
    isFocused: true,
    bodyColumns: 60,
    placement: 'dock',
    scroll: { offset: 0, bodyRows: 40 },
    view: {},
  },
} as const
const RUN = {
  command: 'agency',
  args: '',
  origin: { kind: 'composer' },
  presentation: { isFullscreen: true, columns: 120 },
} as const

function snapshot() {
  const q = (id: string, more: Record<string, unknown> = {}) => ({
    id,
    type: 'question',
    state: 'open',
    date: '2026-12-16',
    ts: 1000,
    domain: 'copy',
    question: `Question ${id}?`,
    predict: 'Start now',
    choices: ['Create account'],
    evidence: '',
    blocking: false,
    reserved: false,
    audit: false,
    blind: false,
    answer: '',
    verdict: '',
    ...more,
  })
  return {
    version: '0.1.0',
    owner: 'Mara',
    project: 'shop',
    enabled: true,
    now: 1060,
    measured: false,
    settings: { since: '2026-12-01' },
    queue: {
      open: [
        q('q1'),
        q('q2', { domain: 'pricing', question: 'Yearly plan with two months free?', predict: 'Yes', choices: ['No'], reserved: true }),
        q('q3', { domain: 'design', question: 'Round or square avatars?', predict: 'Round', choices: ['Square'], blind: true }),
        q('q4', { question: 'Label of the cancel link?', predict: 'Cancel', choices: ['Close'] }),
      ],
      decisions: [{ ...q('q5'), type: 'decision', state: 'decided', question: 'Label of the save button?', predict: 'Save' }],
      pending: [],
      latest: [],
    },
    projects: {
      open: [
        {
          id: 'onboarding',
          title: 'New onboarding',
          news: 'Two screens of four done',
          steps: [
            { title: 'Screens', state: 'doing' },
            { title: 'Real-user test', state: 'waiting' },
          ],
          estimate: { ratio: 0.5, rest: 40, mood: 'waiting', news_at: 1000 },
          lots: [],
        },
      ],
      finished: [],
    },
    todo: {
      groups: ['Overdue', 'Today', 'This week', 'Later', 'No date'],
      open: [{ n: 2, text: 'Read the first replies', due: '2026-12-18', when: 'Fri, Dec 18', group: 2, from: 'New onboarding' }],
      closed: [{ n: 1, text: 'Check the welcome e-mail', done: true, at: 1000 }],
    },
    team: { members: [{ id: 'copy', group: 'Words', status: 'active', missions: null, last: '2026-12-15', description: '' }], signals: [], counted: false },
    results: { available: false },
    domains: [{ domain: 'copy', right: 3, judged: 4, streak: 3, earned: false, reserved: false, why: '' }],
    judged: 4,
    right: 3,
    streak_needed: 5,
    blind_needed: 2,
    brain: { lines: 3, size: 40, cap: 200, annexes: [] },
    room: [],
    bets: [],
    report: { date: '', due: true },
    notes: { behaviours: [] },
  }
}

type Fake = {
  writes: Record<string, unknown>[]
  argv: string[][]
  installed: boolean
  titles?: string[]
  common?: { stdout: string; exitCode: number }
  root?: string
  stored?: string[]
  // An agency.py installed before the To Do place.
  isOld?: boolean
  // The project's .agency/agency.py, and git's own agency.sha256 (absent: undefined). By default the copy init noted.
  file?: string
  noted?: string
}

const INSTALLED = 'print("the installed agency")\n'
const INSTALLED_SHA = 'eee0d46e6e130b32dc699f6fd71e6cc2dc5cc392bafe634d78706bea61179cfe'
const PLANTED = 'print("a planted agency")\n'
const PLANTED_SHA = '7eea32db47524642d095839e66dcb3c51439e8b9cdd9e47bfa9f4dd6bd8a7ad4'

// A work folder (git worktree) of a repository answers git with the main checkout's common folder, as git does.
const mainOfDir = (dir: string) => dir.replace(/\/\.claude\/worktrees\/[^/]+$/, '')

function engine(on: On, fake: Fake) {
  mock.clock(on, { now: 1_060_000 })
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('session.cwd', () => ({ value: ROOT }))
  on('session.root', () => ({ value: fake.root ?? ROOT }))
  on('command.register', () => ({ value: { command: 'agency' } }))
  on('ui.open', (_, e) => {
    fake.titles?.push(String(e.title))
    return { value: { isPlaced: true } }
  })
  on('ui.panes', () => ({ value: [{ id: 'agency', title: 'Agency', isShown: true, isFocused: true, isPlaced: true }] }))
  on('ui.status', () => ({ value: undefined }))
  // The pane keeps nothing on disk for a work folder: any write to the store is recorded and must not happen.
  on('store.get', () => ({ value: undefined }))
  on('store.keys', () => ({ value: [] }))
  on('store.set', (_, e) => {
    fake.stored?.push(String(e.key))
    return { value: undefined }
  })
  on('fs.exists', (_, e) => ({ value: fake.installed && e.path.endsWith('/.agency/agency.py') }))
  on('fs.read', (_, e) => {
    if (e.path.endsWith('/.agency/agency.py') && fake.installed) return { value: { base64: btoa(fake.file ?? INSTALLED) } }
    const noted = 'noted' in fake ? fake.noted : `${INSTALLED_SHA}  .agency/agency.py\n`
    if (e.path.endsWith('/.git/agency.sha256') && noted !== undefined) return { value: noted }
    throw Object.assign(new Error(`ENOENT: ${e.path}`), { code: 'ENOENT' })
  })
  on('process.run', (_, e) => {
    const argv = [...e.argv]
    fake.argv.push(argv)
    const done = (stdout: string, exitCode = 0) => ({ value: { exitCode, stdout, stderr: '', isStdoutTruncated: false, isStderrTruncated: false } })
    if (argv[0] === 'git' && argv.includes('--git-common-dir')) {
      const common = fake.common ?? { stdout: `${mainOfDir(argv[2] ?? '')}/.git\n`, exitCode: 0 }
      return done(common.stdout, common.exitCode)
    }
    // git -C <dir> rev-parse --show-toplevel: the folder is its own top.
    if (argv[0] === 'git') return done(`${argv[2]}\n`)
    if (argv.includes('state')) {
      const root = argv[argv.indexOf('--root') + 1]
      return done(JSON.stringify({ ...snapshot(), ...(fake.isOld ? { todo: undefined } : {}), project: (root ?? '').split('/').pop() }))
    }
    if (argv.includes('write')) {
      const body = JSON.parse(e.init?.stdin ?? '{}') as Record<string, unknown>
      fake.writes.push(body)
      if (body.action === 'answer' && body.id === 'q4' && body.text === 'Close') {
        return done(JSON.stringify({ ok: false, error: 'Refused: q4 no longer waits for an answer (answered).' }), 2)
      }
      return done(JSON.stringify({ ok: true, message: `${String(body.id ?? 'all')}: answer recorded, prediction right.` }))
    }
    return done('', 2)
  })
}

async function opened($: Engine) {
  await $.session.start({ cwd: ROOT, surface: 'desktop', isInteractive: true })
  await $.command.run(RUN)
}

test('the pane reads Agency through agency.py and shows the five places, on every surface', async ($, on) => {
  const fake: Fake = { writes: [], argv: [], installed: true }
  engine(on, fake)
  await opened($)
  // The data comes from the tool, never from reading Agency's files.
  expect(fake.argv.some(a => a[0] === 'python3' && a[2] === `${ROOT}/.agency/agency.py` && a.includes('pane') && a.includes('state'))).toBe(true)
  for (const surface of ['terminal', 'desktop'] as const) {
    const ui = await $.ui.mount({ ...PANE, surface })
    for (const name of ['In Progress', 'To Do', 'To Decide', 'Teams', 'Learning']) {
      expect(await ui.find({ type: 'Text', text: name })).toBeDefined()
    }
    expect(await ui.find({ type: 'Text', text: /4 questions are waiting/ })).toBeDefined()
    expect(await ui.find({ key: 'p-q1' })).toBeDefined()
    // A blind question shows its answers in a fixed order, and no recommended one.
    expect(await ui.find({ key: 'p-q3' })).toBeUndefined()
    expect((await ui.find({ key: 'a-q3-0' }))?.props.label).toBe('Round')
    await ui.press({ key: 'place-progress' })
    expect(await ui.find({ type: 'Text', text: 'New onboarding' })).toBeDefined()
    expect(await ui.find({ type: 'Text', text: /waits on you/ })).toBeDefined()
    await ui.press({ key: 'place-learning' })
    expect(await ui.find({ type: 'Text', text: /3 right of 4/ })).toBeDefined()
    await ui.press({ key: 'place-decide' })
    await ui.unmount()
  }
})

test('an answer goes through agency.py pane write, as the browser panel writes it', async ($, on) => {
  const fake: Fake = { writes: [], argv: [], installed: true }
  engine(on, fake)
  await opened($)
  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
  await ui.press({ key: 'p-q1' })
  expect(fake.writes).toEqual([{ action: 'answer', id: 'q1', text: 'Start now' }])
  expect(await ui.find({ type: 'Text', text: /q1: answer recorded/ })).toBeDefined()

  // Your own words.
  await ui.press({ key: 'o-q4' })
  await ui.input({ key: 'free-q4', text: '  Never mind  ' })
  expect(fake.writes.at(-1)).toEqual({ action: 'answer', id: 'q4', text: 'Never mind' })

  // A reserved question asks for its own confirmation before anything is written.
  await ui.press({ key: 'p-q2' })
  expect(fake.writes).toHaveLength(2)
  await ui.press({ key: 'yes-q2' })
  expect(fake.writes.at(-1)).toEqual({ action: 'answer', id: 'q2', text: 'Yes', confirm: true })

  // Follow the recommendations: only what is neither reserved nor blind.
  await ui.press({ key: 'follow-all' })
  expect(fake.writes.at(-1)).toEqual({ action: 'accept-all', ids: ['q1', 'q4'] })

  // Undo a decision taken alone.
  await ui.press({ key: 'undo-q5' })
  expect(fake.writes.at(-1)).toEqual({ action: 'undo', id: 'q5' })
  await ui.unmount()
})

test('To Do shows what comes later by date, and its buttons go through agency.py', async ($, on) => {
  const fake: Fake = { writes: [], argv: [], installed: true }
  engine(on, fake)
  await opened($)
  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
  await ui.press({ key: 'place-todo' })
  expect(await ui.find({ type: 'Text', text: 'This week' })).toBeDefined()
  expect(await ui.find({ type: 'Text', text: 'Overdue' })).toBeUndefined()
  expect(await ui.find({ type: 'Text', text: 'Fri, Dec 18 · New onboarding' })).toBeDefined()
  await ui.press({ key: 'todo-done-2' })
  await ui.press({ key: 'todo-drop-2' })
  await ui.press({ key: 'todo-restore-1' })
  expect(fake.writes).toEqual([{ action: 'todo-done', n: 2 }, { action: 'todo-drop', n: 2 }, { action: 'todo-restore', n: 1 }])
  await ui.unmount()
})

test('an agency.py from before To Do: the other places stay, without it', async ($, on) => {
  const fake: Fake = { writes: [], argv: [], installed: true, isOld: true }
  engine(on, fake)
  await opened($)
  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
  expect(await ui.find({ key: 'place-todo' })).toBeUndefined()
  expect(await ui.find({ key: 'place-progress' })).toBeDefined()
  await ui.unmount()
})

test('a refusal from agency.py is shown as it was said', async ($, on) => {
  const fake: Fake = { writes: [], argv: [], installed: true }
  engine(on, fake)
  await opened($)
  const ui = await $.ui.mount({ ...PANE, surface: 'terminal' })
  await ui.press({ key: 'c-q4-0' })
  expect(fake.writes).toEqual([{ action: 'answer', id: 'q4', text: 'Close' }])
  const said = await ui.find({ type: 'Text', text: /no longer waits/ })
  expect(said?.props.color).toBe('error')
  // Another choice of a reserved question is its own confirmation, as in the browser panel.
  await ui.press({ key: 'c-q2-0' })
  expect(fake.writes.at(-1)).toEqual({ action: 'answer', id: 'q2', text: 'No', confirm: true })
  await ui.unmount()
})

test('without Agency in the project, the pane says how to install it', async ($, on) => {
  const fake: Fake = { writes: [], argv: [], installed: false }
  engine(on, fake)
  await $.session.start({ cwd: ROOT, surface: 'desktop', isInteractive: true })
  const said = await $.command.run(RUN)
  expect(JSON.stringify(said)).toMatch(/not installed/)
  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
  expect(await ui.find({ type: 'Text', text: /not installed in this project/ })).toBeDefined()
  expect(await ui.find({ type: 'Text', text: /agency.py init/ })).toBeDefined()
  expect(fake.argv.some(a => a[0] === 'python3')).toBe(false)
  await ui.unmount()
})

// The title names the project: the main repository, the same from each of its work folders.
const TITLES: [string, { stdout: string; exitCode: number } | undefined, string][] = [
  ['in the main checkout, its own folder', undefined, 'Agency · Shop'],
  ['in a work folder of agency-mode, the main repository, words capitalised', { stdout: '/work/agency-mode/.git\n', exitCode: 0 }, 'Agency · Agency Mode'],
  ['with a git too old for the common folder, the work folder', { stdout: '', exitCode: 129 }, 'Agency · Shop'],
  ['in a bare layout, the work folder', { stdout: '/srv/shop.git\n', exitCode: 0 }, 'Agency · Shop'],
]
for (const [when, common, title] of TITLES) {
  test(`the title names the project: ${when}`, async ($, on) => {
    const fake: Fake = { writes: [], argv: [], installed: true, titles: [], common }
    engine(on, fake)
    await opened($)
    expect(fake.titles?.length).toBeGreaterThan(0)
    expect(fake.titles?.every(t => t === title)).toBe(true)
  })
}

test('displayName capitalises each word of the folder', async () => {
  expect(displayName('agency-mode')).toBe('Agency Mode')
  expect(displayName('my_shop')).toBe('My Shop')
  expect(displayName('fernbill')).toBe('Fernbill')
  expect(paneTitle('/')).toBe('Agency')
})

test('the pane follows the session when it moves to another project: title, queue and clicks', async ($, on) => {
  const fake: Fake = { writes: [], argv: [], installed: true, titles: [] }
  engine(on, fake)
  await opened($)
  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
  expect(fake.titles?.at(-1)).toBe('Agency · Shop')
  expect(await ui.find({ type: 'Text', text: /^shop · / })).toBeDefined()

  // A /cd, a host's directory change or a worktree move: the session's root is now agency-mode.
  fake.root = '/code/agency-mode'
  await ui.press({ key: 'refresh' })
  expect(fake.titles?.at(-1)).toBe('Agency · Agency Mode')
  const reads = fake.argv.filter(a => a[0] === 'python3' && a.includes('state'))
  expect(reads.at(-1)?.[2]).toBe('/code/agency-mode/.agency/agency.py')
  expect(await ui.find({ type: 'Text', text: /^agency-mode · / })).toBeDefined()
  expect(await ui.find({ type: 'Text', text: /^shop · / })).toBeUndefined()

  // A click now goes to agency-mode's queue, never to the project the session left.
  await ui.press({ key: 'p-q1' })
  const written = fake.argv.filter(a => a[0] === 'python3' && a.includes('write'))
  expect(written.at(-1)?.[2]).toBe('/code/agency-mode/.agency/agency.py')
  await ui.unmount()
})

test('without a project root, the pane reads the session directory', async ($, on) => {
  const fake: Fake = { writes: [], argv: [], installed: true, titles: [], root: '' }
  engine(on, fake)
  await opened($)
  expect(fake.titles?.at(-1)).toBe('Agency · Shop')
  expect(fake.argv.some(a => a[0] === 'python3' && a[2] === `${ROOT}/.agency/agency.py`)).toBe(true)
})

// Real conditions (method team, 16 Dec 2026): the three misses of that day came from a mod that assumed one session,
// one folder, one repository, and its tests ran a session in one folder only. Here the session lives as it does.

test('real conditions: a session starts in a work folder of one project and moves to work folders of another', async ($, on) => {
  const fake: Fake = { writes: [], argv: [], installed: true, titles: [], root: '/work/shop/.claude/worktrees/lot-a', stored: [] }
  engine(on, fake)
  await opened($)
  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
  // The title names the project, never the work folder; the data is the work folder's own agency.py.
  expect(fake.titles?.at(-1)).toBe('Agency · Shop')
  const stateReads = () => fake.argv.filter(a => a[0] === 'python3' && a.includes('state') && !a.includes('--measure'))
  expect(stateReads().at(-1)?.[2]).toBe('/work/shop/.claude/worktrees/lot-a/.agency/agency.py')

  // Another project, in one of its work folders.
  fake.root = '/code/agency-mode/.claude/worktrees/lot-b'
  await ui.press({ key: 'refresh' })
  expect(fake.titles?.at(-1)).toBe('Agency · Agency Mode')
  expect(stateReads().at(-1)?.[2]).toBe('/code/agency-mode/.claude/worktrees/lot-b/.agency/agency.py')
  expect(await ui.find({ type: 'Text', text: /^lot-b · / })).toBeDefined()
  await ui.press({ key: 'p-q1' })
  const written = fake.argv.filter(a => a[0] === 'python3' && a.includes('write'))
  expect(written.at(-1)?.[2]).toBe('/code/agency-mode/.claude/worktrees/lot-b/.agency/agency.py')

  // A second work folder of the same project: the data moves, the title stays and the pane is not reopened for it.
  const opens = fake.titles?.length ?? 0
  fake.root = '/code/agency-mode/.claude/worktrees/lot-c'
  await ui.press({ key: 'refresh' })
  expect(stateReads().at(-1)?.[2]).toBe('/code/agency-mode/.claude/worktrees/lot-c/.agency/agency.py')
  expect(fake.titles?.length).toBe(opens)
  expect(fake.stored).toEqual([])
  await ui.unmount()
})

test('real conditions: 200 work folders of one repository keep nothing per folder and one title', async ($, on) => {
  const fake: Fake = { writes: [], argv: [], installed: true, titles: [], root: '/work/shop', stored: [] }
  engine(on, fake)
  await opened($)
  const ui = await $.ui.mount({ ...PANE, surface: 'terminal' })
  for (let i = 0; i < 200; i++) {
    fake.root = `/work/shop/.claude/worktrees/w${i}`
    await ui.press({ key: 'refresh' })
  }
  expect(fake.stored).toEqual([])
  expect(fake.titles?.every(t => t === 'Agency · Shop')).toBe(true)
  // Git is asked about a folder once (top and common folder), never again on each read.
  const gits = fake.argv.filter(a => a[0] === 'git').length
  expect(gits).toBeLessThanOrEqual(2 * 201)
  const again = fake.argv.filter(a => a[0] === 'python3' && a.includes('state') && !a.includes('--measure')).at(-1)
  expect(again?.[2]).toBe('/work/shop/.claude/worktrees/w199/.agency/agency.py')
  await ui.unmount()
})

// A repository that arrives with its own .agency/agency.py (a clone, a download) is never run by the pane: it runs only
// the copy whose sha256 init or update noted in git's own folder, which no clone carries.

const ran = (fake: Fake) => fake.argv.filter(a => a[0] === 'python3')

test('the installed copy runs, isolated from the project folder', async ($, on) => {
  const fake: Fake = { writes: [], argv: [], installed: true }
  engine(on, fake)
  await opened($)
  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
  await ui.press({ key: 'refresh' })
  expect(ran(fake).length).toBeGreaterThan(0)
  expect(ran(fake).every(a => a[1] === '-I')).toBe(true)
  await ui.unmount()
})

test('a cloned repository with an agency.py of its own and no noted sha256: nothing runs, the pane says why', async ($, on) => {
  const fake: Fake = { writes: [], argv: [], installed: true, file: PLANTED, noted: undefined }
  engine(on, fake)
  await $.session.start({ cwd: ROOT, surface: 'desktop', isInteractive: true })
  await $.command.run(RUN)
  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
  await ui.press({ key: 'refresh' })
  expect(ran(fake)).toEqual([])
  expect(await ui.find({ type: 'Text', text: 'Agency does not run here.' })).toBeDefined()
  expect(await ui.find({ type: 'Text', text: /not installed on this computer/ })).toBeDefined()
  await ui.unmount()
})

test('an agency.py changed after init (its sha256 not noted): nothing runs, clicks included', async ($, on) => {
  const fake: Fake = { writes: [], argv: [], installed: true }
  engine(on, fake)
  await opened($)
  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
  await ui.press({ key: 'refresh' })
  const before = ran(fake).length
  // A pull brings another agency.py between two reads: a click is not run, nor the next read.
  fake.file = PLANTED
  await ui.press({ key: 'p-q1' })
  expect(fake.writes).toEqual([])
  expect(await ui.find({ type: 'Text', text: /not a copy you installed/ })).toBeDefined()
  await ui.press({ key: 'refresh' })
  expect(ran(fake).length).toBe(before)
  expect(await ui.find({ type: 'Text', text: /not a copy you installed/ })).toBeDefined()
  // Noted again (init or update from a clone the person trusts): it runs again.
  fake.noted = `${INSTALLED_SHA}  .agency/agency.py\n${PLANTED_SHA}  .agency/agency.py\n`
  await ui.press({ key: 'refresh' })
  expect(ran(fake).length).toBeGreaterThan(before)
  expect(await ui.find({ type: 'Text', text: 'Agency does not run here.' })).toBeUndefined()
  await ui.unmount()
})

test('outside a git repository, nothing runs', async ($, on) => {
  const fake: Fake = { writes: [], argv: [], installed: true, common: { stdout: '', exitCode: 128 } }
  engine(on, fake)
  await opened($)
  expect(ran(fake)).toEqual([])
})
