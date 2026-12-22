import type { ElementConstructor } from 'claude-code'

import type { Item, Measure, Moment, Place, Project, Snapshot, Step, Team, View } from '../types'

// The five places of the browser panel, drawn with Claude Code's own elements. Ink on a flat ground, square frames,
// labels in the machine voice (monospace, Title Case), colour only as a mark: right, wrong, blocking.

type C = ElementConstructor<any>
export type Els = { Box: C; Text: C; Button: C; Input: C; Progress: C }

export type Actions = {
  go: (place: Place) => void
  refresh: () => void
  answer: (id: string, text: string, confirm?: boolean) => void
  acceptAll: (ids: string[]) => void
  undo: (id: string) => void
  todo: (what: 'done' | 'drop' | 'restore', n: number) => void
  turn: (isOn: boolean) => void
  other: (id: string) => void
  confirm: (id: string) => void
}

export type Frame = {
  T: Els
  columns: number
  place: Place
  view: View
  measure: Measure | null
  moment: Moment
  act: Actions
}

const PLACES: [Place, string][] = [
  ['progress', 'In Progress'],
  ['todo', 'To Do'],
  ['decide', 'To Decide'],
  ['teams', 'Teams'],
  ['learning', 'Learning'],
]

const MOOD: Record<string, string> = {
  moving: 'Moving',
  waiting: 'Waiting on you',
  late: 'Taking longer than planned',
  silent: 'No news for over 2 h',
  stopped: 'Nobody on it right now',
  ready: 'Ready to close',
}

export const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`
const pct = (v: number | null | undefined) => (v === null || v === undefined ? 'none' : `${Math.round(v * 100)}%`)

export function ago(now: number, ts: number): string {
  if (!ts) return ''
  const s = Math.max(0, now - ts)
  if (s < 60) return 'just now'
  if (s < 3600) return `${Math.round(s / 60)} min ago`
  if (s < 86400) return `${Math.round(s / 3600)} h ago`
  return `${Math.round(s / 86400)} d ago`
}

export function restText(m: number): string {
  if (m < 5) return 'almost done'
  if (m < 58) return `about ${Math.max(5, Math.round(m / 5) * 5)} min left`
  if (m < 300) {
    const q = Math.round(m / 15) * 15
    const hh = Math.floor(q / 60)
    const mm = q % 60
    return `about ${hh} h${mm ? ` ${String(mm).padStart(2, '0')}` : ''} left`
  }
  return `about ${Math.round(m / 60)} h left`
}

// What can be answered in one click for all: never a reserved question, a blind one or an audit.
export const easyOf = (open: Item[]) => open.filter(x => !x.reserved && !x.blind && !x.audit)

// ---------------------------------------------------------------- pieces

function label(f: Frame, text: string) {
  const { Text } = f.T
  return (
    <Text mono size="caption" dimColor>
      {text}
    </Text>
  )
}

function card(f: Frame, children: unknown) {
  const { Box } = f.T
  return (
    <Box flexDirection="column" borderStyle="single" borderColor="subtle" paddingX="sm" paddingY="xs" gap="sm">
      {children}
    </Box>
  )
}

function small(f: Frame, text: unknown, color?: string) {
  const { Text } = f.T
  return (
    <Text size="footnote" dimColor={!color} color={color}>
      {text}
    </Text>
  )
}

function header(f: Frame, s: Snapshot | null) {
  const { Box, Text, Button } = f.T
  const open = s?.queue.open.length ?? 0
  return (
    <Box flexDirection="column" gap="xs">
      <Box flexDirection="row" justifyContent="space-between" alignItems="flex-start" gap="sm">
        <Text size="title" weight="medium">
          Agency
        </Text>
        <Button key="refresh" plain label={f.moment.busy ? 'Writing...' : 'Refresh'} onPress={() => f.act.refresh()} />
      </Box>
      {s ? small(f, `${s.project} · ${s.owner}'s chief of staff`) : false}
      {s ? (
        <Text size="footnote" color={s.enabled ? 'success' : 'inactive'}>
          {s.enabled ? `● On${s.settings.since ? ` since ${s.settings.since}` : ''}` : '○ Off: sessions work as before'}
          {open > 0 ? <Text color="warning">{`  ·  ${open} to decide`}</Text> : ''}
        </Text>
      ) : (
        false
      )}
    </Box>
  )
}

function places(f: Frame, s: Snapshot) {
  const { Box, Text, Button } = f.T
  const count: Record<Place, number> = {
    progress: s.projects.open.length,
    todo: s.todo?.open.length ?? 0,
    decide: s.queue.open.length,
    teams: (f.measure?.team ?? s.team).signals.length,
    learning: 0,
  }
  return (
    <Box flexDirection="row" flexWrap="wrap" columnGap="md" rowGap="xs">
      {PLACES.filter(([p]) => p !== 'todo' || s.todo).map(([p, name]) => {
        const isOn = f.place === p
        return (
          <Button key={`place-${p}`} plain onPress={() => f.act.go(p)}>
            <Text weight={isOn ? 'semibold' : 'regular'} underline={isOn} dimColor={!isOn}>
              {name}
            </Text>
            {count[p] > 0 ? <Text color={p === 'decide' ? 'warning' : 'inactive'}>{` ${count[p]}`}</Text> : ''}
          </Button>
        )
      })}
    </Box>
  )
}

function modeRow(f: Frame, s: Snapshot) {
  const { Box, Button } = f.T
  return (
    <Box flexDirection="row" alignItems="center" gap="sm" flexWrap="wrap">
      <Button key="switch" label={s.enabled ? 'Turn Agency Off' : 'Turn Agency On'} onPress={() => f.act.turn(!s.enabled)} />
      {small(f, 'For this clone. Applies to sessions opened next.')}
    </Box>
  )
}

function steps(f: Frame, list: Step[], key: string) {
  const { Box, Text } = f.T
  const mark: Record<string, string> = { done: '✓', doing: '●', waiting: '◐', todo: '○' }
  return (
    <Box key={key} flexDirection="column">
      {list.map((st, i) => (
        <Text size="footnote" dimColor={st.state === 'done'}>
          {`${mark[st.state] ?? '○'} ${st.title}`}
          {st.state === 'waiting' ? <Text color="warning"> · waits on you</Text> : ''}
          {st.with && st.state !== 'done' ? <Text dimColor> · with the step before</Text> : ''}
        </Text>
      ))}
    </Box>
  )
}

function estimate(f: Frame, p: { estimate: Project['estimate'] }) {
  const { Progress } = f.T
  const e = p.estimate
  // The surface writes the percentage beside the bar; the label says what is left.
  const text = e.mood === 'ready' ? 'every step done' : restText(e.rest)
  const color = e.mood === 'waiting' ? 'warning' : e.mood === 'late' || e.mood === 'silent' ? 'error' : e.mood === 'ready' ? 'success' : undefined
  return <Progress label={text} value={Math.min(1, Math.max(0, e.ratio))} color={color} />
}

// ---------------------------------------------------------------- In progress

function progress(f: Frame, s: Snapshot) {
  const { Box, Text } = f.T
  const P = s.projects
  const cards: unknown[] = []
  if (P.open.length === 0) {
    cards.push(
      card(f, [
        <Text size="body">Nothing big under way.</Text>,
        small(f, 'When a session starts a piece of work with several steps or several lots, it writes it here with agency.py project open, and moves it step by step. A small task is never shown.'),
      ]),
    )
  }
  for (const p of P.open) {
    const news = [p as Project | Project['lots'][number], ...p.lots].filter(x => x.news).sort((a, b) => b.estimate.news_at - a.estimate.news_at)[0]
    cards.push(
      card(f, [
        <Box flexDirection="row" justifyContent="space-between" gap="sm" flexWrap="wrap">
          <Text size="body" weight="medium">
            {p.title}
          </Text>
          {small(f, MOOD[p.estimate.mood] ?? p.estimate.mood, p.estimate.mood === 'waiting' ? 'warning' : undefined)}
        </Box>,
        estimate(f, p),
        news ? <Text size="footnote">{news.news}</Text> : false,
        ...(p.lots.length
          ? [
              ...p.lots.filter(l => l.estimate.mood !== 'ready').map(l => (
                <Box key={`lot-${p.id}-${l.id}`} flexDirection="column" gap="xs">
                  <Text size="footnote" weight="medium">
                    {l.title}
                  </Text>
                  {estimate(f, l)}
                  {steps(f, l.steps, `steps-${p.id}-${l.id}`)}
                </Box>
              )),
              ...(p.lots.some(l => l.estimate.mood === 'ready')
                ? [label(f, 'Ready, Leave Together'), ...p.lots.filter(l => l.estimate.mood === 'ready').map(l => small(f, `✓ ${l.title}`, 'success'))]
                : []),
              label(f, 'Then Once For All'),
              steps(f, p.steps, `steps-${p.id}`),
            ]
          : [steps(f, p.steps, `steps-${p.id}`)]),
        small(f, `Last news ${ago(s.now, p.estimate.news_at)}`),
      ]),
    )
  }
  if (P.finished.length) {
    cards.push(
      card(f, [
        label(f, 'Finished Recently'),
        ...P.finished.map((x, i) => (
          <Text size="footnote">
            {x.title}
            <Text color="success">{` · finished ${ago(s.now, x.finished)}`}</Text>
          </Text>
        )),
      ]),
    )
  }
  return cards
}

// ---------------------------------------------------------------- To do

// What comes later, by due date: never on a card, which shows only what runs.
function todo(f: Frame, s: Snapshot) {
  const { Box, Text, Button } = f.T
  const T = s.todo ?? { groups: [], open: [], closed: [] }
  const act = (what: 'done' | 'drop' | 'restore', n: number) => () => !f.moment.busy && f.act.todo(what, n)
  const cards: unknown[] = []
  if (T.open.length === 0) {
    cards.push(card(f, [<Text size="body">Nothing to do later.</Text>, small(f, 'What a session keeps for another day lands here, with its date. It never holds a project open.')]))
  }
  T.groups.forEach((title, g) => {
    const rows = T.open.filter(x => x.group === g)
    if (rows.length === 0) return
    cards.push(
      card(f, [
        label(f, title),
        ...rows.map(x => (
          <Box key={`todo-${x.n}`} flexDirection="row" justifyContent="space-between" gap="sm" alignItems="flex-start">
            <Box flexDirection="column" flexShrink={1}>
              <Text size="footnote">{x.text}</Text>
              {x.when || x.from ? small(f, [x.when, x.from].filter(Boolean).join(' · ')) : false}
            </Box>
            <Box flexDirection="row" alignItems="center" gap="sm" flexShrink={0}>
              <Button key={`todo-done-${x.n}`} label="Done" onPress={act('done', x.n)} />
              <Button key={`todo-drop-${x.n}`} plain label="Drop" onPress={act('drop', x.n)} />
            </Box>
          </Box>
        )),
      ]),
    )
  })
  if (T.closed.length) {
    cards.push(
      card(f, [
        label(f, 'Closed Recently'),
        ...T.closed.map(x => (
          <Box key={`todo-closed-${x.n}`} flexDirection="row" justifyContent="space-between" gap="sm" alignItems="flex-start">
            {small(f, `${x.done ? '✓' : '✕'} ${x.text} · ${ago(s.now, x.at)}`)}
            <Button key={`todo-restore-${x.n}`} plain label="Restore" onPress={act('restore', x.n)} />
          </Box>
        )),
      ]),
    )
  }
  return cards
}

// ---------------------------------------------------------------- To decide

// A production yes lets exact commands run until it ends: said in plain words, the commands stay with the agent.
function letsThrough(x: Item): string {
  const n = x.commands?.length ?? 0
  if (!n) return ''
  const until = x.until ? `until ${new Date(x.until * 1000).toTimeString().slice(0, 5)}` : 'for an hour'
  return ` Your yes lets the agent run ${n === 1 ? 'this step' : `these ${n} steps`}, ${until}.`
}

function question(f: Frame, s: Snapshot, x: Item) {
  const { Box, Text, Button, Input } = f.T
  const tag: [string, string | undefined] = x.blocking
    ? ['Blocks a session', 'error']
    : x.reserved
      ? ['Reserved to you', 'warning']
      : x.audit
        ? ['Audit', 'warning']
        : ['Can wait', undefined]
  const isConfirming = f.moment.confirm === x.id
  const isFree = f.moment.other === x.id
  const disabled = f.moment.busy
  const pick = (text: string) => f.act.answer(x.id, text, x.reserved || undefined)
  let buttons: unknown[]
  if (x.blind) {
    buttons = [x.predict, ...x.choices]
      .slice()
      .sort((a, b) => a.localeCompare(b))
      .map((c, i) => <Button key={`a-${x.id}-${i}`} label={c} onPress={() => !disabled && f.act.answer(x.id, c)} />)
  } else if (isConfirming) {
    buttons = [
      <Button key={`yes-${x.id}`} variant="primary" label={`Confirm: ${x.predict}`} onPress={() => !disabled && pick(x.predict)} />,
      <Button key={`cancel-${x.id}`} plain label="Cancel" onPress={() => f.act.confirm('')} />,
    ]
  } else {
    buttons = [
      <Button
        key={`p-${x.id}`}
        variant="primary"
        label={x.predict}
        onPress={() => (disabled ? undefined : x.reserved ? f.act.confirm(x.id) : pick(x.predict))}
      />,
      ...x.choices.map((c, i) => <Button key={`c-${x.id}-${i}`} label={c} onPress={() => !disabled && pick(c)} />),
    ]
  }
  if (!isConfirming) buttons.push(<Button key={`o-${x.id}`} plain label={isFree ? 'Close' : 'Other answer'} onPress={() => f.act.other(x.id)} />)
  const hint = x.blind
    ? 'Asked blind: the prediction is hidden, so your answer is not anchored on it.'
    : x.audit
      ? `Audit, drawn at random: the agent would have decided this alone. Until you answer, it decides nothing else in ${x.domain}.`
      : x.reserved
        ? `Reserved: confirmed on its own, never in bulk.${letsThrough(x)}`
        : 'The first button is the recommended answer.'
  return (
    <Box key={`q-${x.id}`} flexDirection="column" gap="xs">
      <Text size="footnote">
        <Text color={tag[1]} dimColor={!tag[1]}>
          {tag[0]}
        </Text>
        <Text dimColor>{` · ${x.id} · ${x.domain} · ${ago(s.now, x.ts)}`}</Text>
      </Text>
      <Text size="body">{x.question}</Text>
      <Box flexDirection="row" flexWrap="wrap" columnGap="sm" rowGap="xs">
        {buttons}
      </Box>
      {isFree ? (
        <Input
          key={`free-${x.id}`}
          label="Your answer"
          placeholder="Your own words"
          submitLabel="send"
          autoFocus
          onSubmit={(text: string) => {
            const said = text.trim()
            if (said && !disabled) f.act.answer(x.id, said, x.reserved || undefined)
          }}
        />
      ) : (
        false
      )}
      {small(f, hint)}
      {x.evidence ? small(f, `Evidence: ${x.evidence}`) : false}
    </Box>
  )
}

function verdict(x: Item): [string, string | undefined] {
  return x.verdict === 'right' ? ['prediction right', 'success'] : x.verdict === 'wrong' ? ['prediction wrong', 'error'] : ['prediction to be judged', undefined]
}

function decide(f: Frame, s: Snapshot) {
  const { Box, Text, Button } = f.T
  const q = s.queue.open
  const easy = easyOf(q)
  const blocking = q.filter(x => x.blocking).length
  const cards: unknown[] = [
    card(f, [
      <Text size="body" color={blocking ? 'error' : undefined}>
        {q.length
          ? `${plural(q.length, 'question')} ${q.length === 1 ? 'is' : 'are'} waiting${blocking ? `, ${blocking} blocking a session.` : '.'}`
          : 'Nothing waits for you.'}
      </Text>,
      small(f, 'Everything your sessions ask lands here, blocking first. Sessions keep working; each gets your answer at its next turn.'),
      easy.length > 1 ? (
        <Box flexDirection="column" gap="xs">
          <Box flexDirection="row">
            <Button key="follow-all" label={`Follow the ${easy.length} recommendations`} onPress={() => !f.moment.busy && f.act.acceptAll(easy.map(x => x.id))} />
          </Box>
          {small(f, 'Except what is reserved to you or asked blind. Recorded as bulk clicks: they never extend a streak.')}
        </Box>
      ) : (
        false
      ),
    ]),
  ]
  if (q.length) cards.push(card(f, q.map(x => question(f, s, x))))
  const decided = s.queue.decisions.filter(x => x.state === 'decided')
  if (decided.length) {
    cards.push(
      card(f, [
        label(f, `Decided For You · ${decided.length}`),
        small(f, 'Taken alone in a domain the agent earned. Undo puts the count of that domain back to zero.'),
        ...decided.map(x => (
          <Box key={`d-${x.id}`} flexDirection="row" justifyContent="space-between" gap="sm" alignItems="flex-start">
            <Box flexDirection="column" flexShrink={1}>
              <Text size="footnote">{x.question}</Text>
              {small(f, `${x.id} · ${x.domain} · ${x.date} · decided: ${x.predict}`)}
            </Box>
            <Button key={`undo-${x.id}`} label="Undo" onPress={() => !f.moment.busy && f.act.undo(x.id)} />
          </Box>
        )),
      ]),
    )
  }
  const done = (title: string, list: Item[], line: (x: Item) => string) =>
    card(f, [
      label(f, title),
      ...list.map(x => {
        const [v, color] = verdict(x)
        return (
          <Box key={`${title}-${x.id}`} flexDirection="column">
            <Text size="footnote">{x.question}</Text>
            <Text size="footnote">
              <Text dimColor>{`${line(x)} · `}</Text>
              <Text color={color} dimColor={!color}>
                {v}
              </Text>
            </Text>
          </Box>
        )
      }),
    ])
  if (s.queue.pending.length) {
    cards.push(done('Answered', s.queue.pending, x => `${x.state === 'undone' ? 'You undid this decision' : `Your answer: ${x.answer}`} · ${x.delivery ?? ''}`))
  }
  if (s.queue.latest.length) {
    cards.push(done('Latest Answers', s.queue.latest, x => `${x.state === 'undone' ? 'Undone' : `Your answer: ${x.answer}`} · predicted: ${x.predict}`))
  }
  return cards
}

// ---------------------------------------------------------------- Teams

function teams(f: Frame, s: Snapshot) {
  const { Box, Text } = f.T
  const T: Team = f.measure?.team ?? s.team
  const R = f.measure?.results ?? s.results
  const groups = new Map<string, Team['members']>()
  for (const m of T.members) groups.set(m.group, [...(groups.get(m.group) ?? []), m])
  const active = T.members.filter(m => m.status === 'active').length
  const cards: unknown[] = [
    modeRow(f, s),
    card(f, [
      <Text size="body">{T.members.length ? `${plural(T.members.length, 'agent')} · ${active} active in the last 14 days` : 'No team yet.'}</Text>,
      small(f, 'Each agent in .claude/agents/ is a team. A group: line in its frontmatter places it; its memory lives in .claude/skills/<team>/ (RULES.md, LOG.md).'),
      f.measure ? false : small(f, "Counting missions from this repository's Claude Code transcripts..."),
    ]),
  ]
  for (const [g, ms] of groups) {
    cards.push(
      card(f, [
        label(f, g),
        ...ms.map(m => {
          const st = m.status === 'active' ? 'active' : m.status === 'on request' ? 'on request' : 'at rest'
          const missions = m.missions === null ? '' : ` · ${plural(m.missions, 'mission')} in 14 days`
          return (
            <Box key={`m-${m.id}`} flexDirection="column">
              <Text size="footnote" weight="medium">
                {m.id}
                <Text color={st === 'active' ? 'success' : undefined} dimColor={st !== 'active'}>{`  ${st}`}</Text>
              </Text>
              {small(f, `${m.last ? `last work ${m.last}` : 'no work yet'}${missions}`)}
            </Box>
          )
        }),
      ]),
    )
  }
  cards.push(
    card(f, [
      label(f, 'Health'),
      <Text size="footnote" color={T.signals.length ? 'warning' : undefined}>
        {T.signals.length ? `${plural(T.signals.length, 'signal')} on your teams` : 'Every team is in shape.'}
      </Text>,
      ...T.signals.map((sig, i) => (
        <Box key={`sig-${i}`} flexDirection="column">
          <Text size="footnote">
            {`${sig.team} · ${sig.title} · `}
            <Text color={sig.safe ? 'success' : 'warning'}>{sig.safe ? 'safe' : 'needs you'}</Text>
          </Text>
          {small(f, sig.detail)}
        </Box>
      )),
    ]),
  )
  const A = R.now
  const B = R.before
  cards.push(
    card(f, [
      label(f, 'Results · Last 14 Days'),
      R.available && A && A.requests
        ? [
            <Text size="footnote">{`First-try success ${pct(A.first_try_rate)}${B && B.requests ? ` · before ${pct(B.first_try_rate)}` : ''}`}</Text>,
            <Text size="footnote">{`Messages per request ${A.per_request ?? 'none'}${B && B.requests ? ` · before ${B.per_request ?? 'none'}` : ''}`}</Text>,
          ]
        : small(f, f.measure ? "Not measured yet: the share of your requests done right the first time, and your messages per request, read from this repository's Claude Code transcripts." : 'Measuring...'),
    ]),
  )
  return cards
}

// ---------------------------------------------------------------- Learning

function learning(f: Frame, s: Snapshot) {
  const { Box, Text, Button } = f.T
  const q = s.queue.open
  const blocking = q.filter(x => x.blocking).length
  const earned = s.domains.filter(d => d.earned).length
  const B = s.notes.behaviours
  const rewrite = B.filter(b => b.verdict === 'rewrite').length
  const reinforce = B.filter(b => b.verdict === 'reinforce').length
  const waiting = s.room.filter(t => t.state === 'to wake' || t.state === 'woken' || t.state === 'raised').length
  const held = s.bets.filter(b => b.state === 'held').length
  const proposed = s.bets.filter(b => b.state === 'proposed').length
  const rows: [string, string, string | undefined, Place | null][] = [
    ['To decide', q.length ? `${plural(q.length, 'question')}${blocking ? ` · ${blocking} blocking` : ''}` : 'nothing waits', blocking ? 'error' : q.length ? 'warning' : 'success', 'decide'],
    ['Brain', `${plural(s.brain.lines, 'line')} in the core${s.brain.annexes.length ? `, ${plural(s.brain.annexes.length, 'annex', 'annexes')}` : ''}`, s.brain.size > s.brain.cap ? 'warning' : undefined, null],
    ['Notes', B.length ? `${rewrite ? `${rewrite} to review · ` : ''}${reinforce} to reinforce` : 'no behaviour scored yet', rewrite ? 'warning' : undefined, null],
    ['Room', s.room.length ? `${plural(s.room.length, 'thread')}${waiting ? ` · ${waiting} waiting` : ''}` : 'no thread yet', undefined, null],
    ['Bets', s.bets.length ? `${held} held · ${proposed} proposed` : 'no bet yet', undefined, null],
    ['Chief of staff', s.report.date ? `last pass on ${s.report.date}${s.report.due ? ' · due' : ''}` : 'no pass yet', s.report.due ? 'warning' : undefined, null],
    ['Predictions', s.judged ? `${s.judged} judged · ${plural(earned, 'domain')} earned` : 'none judged yet', earned ? 'success' : undefined, null],
  ]
  const need = s.streak_needed
  return [
    modeRow(f, s),
    card(f, [
      label(f, 'The System At A Glance'),
      ...rows.map(([k, v, color, to]) => (
        <Box key={`row-${k}`} flexDirection="row" justifyContent="space-between" gap="sm" flexWrap="wrap">
          {to ? <Button key={`go-${k}`} plain label={k} onPress={() => f.act.go(to)} /> : <Text size="footnote">{k}</Text>}
          <Text size="footnote" color={color} dimColor={!color}>
            {v}
          </Text>
        </Box>
      )),
    ]),
    card(f, [
      label(f, 'Predictions Of Your Answers, By Domain'),
      s.judged ? <Text size="body">{`${s.right} right of ${s.judged}${q.length ? `, ${q.length} waiting` : ''}`}</Text> : false,
      ...(s.domains.length
        ? s.domains.map(d => {
            const n = Math.min(d.streak, need)
            const state = d.reserved ? 'reserved to you' : d.earned ? 'decides alone' : d.streak >= need ? `asks you: ${d.why}` : `streak ${n} of ${need}`
            return (
              <Box key={`dom-${d.domain}`} flexDirection="column">
                <Text size="footnote">
                  <Text weight="medium">{d.domain}</Text>
                  <Text dimColor>{`  ${d.right} of ${d.judged}  `}</Text>
                  <Text mono>{'■'.repeat(n) + '□'.repeat(Math.max(0, need - n))}</Text>
                </Text>
                {small(f, state, d.reserved ? 'warning' : d.earned ? 'success' : undefined)}
              </Box>
            )
          })
        : [small(f, 'No prediction scored yet. Each answer you give scores the one the agent made; five right in a row in a domain, and the agent decides there alone.')]),
    ]),
  ]
}

// ---------------------------------------------------------------- the pane

function notInstalled(f: Frame) {
  const { Box, Text } = f.T
  return card(f, [
    <Text size="body">Agency is not installed in this project.</Text>,
    small(f, 'Install it from the project folder, in your own terminal:'),
    <Box overflowX="scroll">
      <Text mono size="footnote">
        python3 ~/.agency/agency.py init --owner "Your name"
      </Text>
    </Box>,
    small(f, 'Then type /agency again.'),
  ])
}

function refusedHere(f: Frame, why: string) {
  const { Box, Text } = f.T
  return card(f, [
    <Text size="body">Agency does not run here.</Text>,
    small(f, why, 'warning'),
    small(f, 'To install or reinstall it from a clone you trust, in your own terminal:'),
    <Box overflowX="scroll">
      <Text mono size="footnote">
        python3 ~/.agency/agency.py init
      </Text>
    </Box>,
  ])
}

export function pane(f: Frame) {
  const { Box, Text, Progress } = f.T
  const v = f.view
  const s = v.snap
  let body: unknown[]
  if (v.installed === false) body = [notInstalled(f)]
  else if (v.refused) body = [refusedHere(f, v.refused)]
  else if (!s && v.error) {
    body = [
      card(f, [
        <Text size="body">The pane cannot read Agency.</Text>,
        small(f, v.error, 'error'),
        small(f, 'Check the install with python3 .agency/agency.py doctor in your own terminal.'),
      ]),
    ]
  } else if (!s) body = [<Progress label="Reading Agency" />]
  else {
    const view = { progress, todo, decide, teams, learning }[f.place]
    body = [places(f, s), ...(s.enabled || f.place === 'teams' || f.place === 'learning' ? [] : [modeRow(f, s)]), ...view(f, s)]
  }
  return (
    <Box flexDirection="column" gap="md">
      {header(f, s)}
      {f.moment.said ? small(f, f.moment.said, f.moment.isError ? 'error' : 'success') : false}
      {v.error && s ? small(f, v.error, 'error') : false}
      <Box flexDirection="column" gap="md" overflowY="scroll">
        {body}
        {s ? label(f, `Agency ${s.version} · read from this repository's files, on this machine only`) : false}
      </Box>
    </Box>
  )
}
