// The mod's contract: what it keeps in $.state, and the part of `agency.py pane state` it draws.

export type Place = 'progress' | 'todo' | 'decide' | 'teams' | 'learning'

export type Item = {
  id: string
  type: 'question' | 'decision'
  state: string
  date: string
  ts: number
  domain: string
  question: string
  predict: string
  choices: string[]
  evidence: string
  blocking: boolean
  reserved: boolean
  audit: boolean
  blind: boolean
  answer: string
  verdict: string
  delivery?: string
  // Production only: the exact commands its yes lets through, once each, and when that yes ends (epoch seconds, 0 = an hour after it).
  commands?: string[]
  until?: number
}

export type Step = { title: string; state: 'todo' | 'doing' | 'waiting' | 'done'; with?: boolean }
export type Estimate = { ratio: number; rest: number; mood: string; news_at: number }
export type Lot = { id: string; title: string; news: string; steps: Step[]; estimate: Estimate }
export type Project = Lot & { lots: Lot[] }

export type Todo = { n: number; text: string; due: string; when: string; group: number; from: string }
export type TodoList = { groups: string[]; open: Todo[]; closed: { n: number; text: string; done: boolean; at: number }[] }

export type Member = { id: string; group: string; status: string; missions: number | null; last: string; description: string }
export type Signal = { team: string; title: string; detail: string; safe: boolean; severity: number }
export type Period = { requests: number; first_try_rate: number | null; per_request: number | null }
export type Team = { members: Member[]; signals: Signal[]; counted: boolean }
export type Results = { available: boolean; now?: Period; before?: Period }
export type Domain = { domain: string; right: number; judged: number; streak: number; earned: boolean; reserved: boolean; why: string }

export type Snapshot = {
  version: string
  owner: string
  project: string
  enabled: boolean
  now: number
  measured: boolean
  settings: { since: string }
  queue: { open: Item[]; decisions: Item[]; pending: Item[]; latest: Item[] }
  projects: { open: Project[]; finished: { title: string; finished: number }[] }
  // Absent from an agency.py installed before the To Do place: the pane then draws no such place.
  todo?: TodoList
  team: Team
  results: Results
  domains: Domain[]
  judged: number
  right: number
  streak_needed: number
  blind_needed: number
  brain: { lines: number; size: number; cap: number; annexes: unknown[] }
  room: { state: string }[]
  bets: { state: string }[]
  report: { date: string; due: boolean }
  notes: { behaviours: { verdict: string }[] }
}

// What the pane last read: the project's root, whether Agency is installed there, the light state, and why a read failed.
// refused: '' when the project's agency.py is the copy installed on this machine, else why the pane does not run it.
export type View = { root: string; installed: boolean | null; refused: string; snap: Snapshot | null; error: string; readAt: number }
// The Teams measures, read from the transcripts now and then: they can take seconds on a long history.
export type Measure = { team: Team; results: Results; readAt: number }
// The pane's own moment: a click on its way, the question whose free answer is open, the reserved one awaiting its
// confirmation, and what agency.py said last.
export type Moment = { busy: boolean; other: string; confirm: string; said: string; isError: boolean }

declare module 'claude-code' {
  interface PluginState {
    agency: {
      place: Shaped<Place>
      view: Shaped<View>
      measure: Shaped<Measure | null>
      moment: Shaped<Moment>
    }
  }
}
