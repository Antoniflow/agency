import { Stage } from './kit/stage'
import type { Act } from './kit/act'
import { Collapse } from './kit/motion/Collapse'
import { Roll } from './kit/motion/Roll'
import { App, Card, Note, PaneHead, Past, Say, STAGE, timeline, You } from './shared'

// Story: the founder gives one direction. The main session, their chief of staff, splits it and hands each piece to
// the team that owns it; the Teams place counts each team's missions as it works. The price itself is reserved to the
// founder, so it goes to the queue instead of to a team.

type S = { step: number }
const initial: S = { step: 0 }
const poster: S = { step: 4 }

const TEAMS = [
  { id: 'design', missions: 21, at: 2, last: '2026-12-15' },
  { id: 'copy', missions: 14, at: 2, last: '2026-12-14' },
  { id: 'billing', missions: 9, at: 3, last: '2026-12-09' },
  { id: 'backend', missions: 17, at: 3, last: '2026-12-16' },
]

async function script(a: Act<S>) {
  const T = timeline(a as Act<unknown>, 'team')
  a.mark('team')
  for (let i = 1; i <= 4; i++) {
    await T.at(T.beat(i))
    await a.set({ step: i })
  }
  await T.at(T.end)
}

export default function Team() {
  return (
    <Stage width={STAGE.width} height={STAGE.height} compact={STAGE.compact} initial={initial} poster={poster} script={script} play="once" className="agd agd--team">
      {(s) => (
        <App
          wide={390}
          tall={96}
          chat={
            <>
              <Past turns={[2]} />
              <You>Add a yearly plan to the pricing page.</You>
              <Collapse open={s.step >= 1} reveal="drop" from="below">
                <Say>Splitting it between your teams: design, copy, billing and back end.</Say>
              </Collapse>
              <Collapse open={s.step >= 3} reveal="drop" from="below">
                <Say>
                  Each team works from its own rules and log.<span className="agd-wide-only"> Billing reads its rule on refunds before it wires the plan.</span>
                </Say>
              </Collapse>
              <Collapse open={s.step >= 4} reveal="drop" from="below">
                <Note tone="warn">The yearly price is reserved to you: asked in Agency</Note>
              </Collapse>
            </>
          }
          pane={
            <>
              <PaneHead open={s.step >= 4 ? 1 : 0} place="Teams" />
              <div className="agd-pane__body" data-crop>
                <Card>
                  <p className="agd-body">4 agents · 4 active in the last 14 days</p>
                </Card>
                <Card label="Product">
                  {TEAMS.map((t) => {
                    const on = s.step >= t.at
                    return (
                      <div key={t.id} className="agd-row" data-flash={(on && s.step === t.at) || undefined}>
                        <span>
                          <b>{t.id}</b> <span className="agd-tag agd-tag--ok">active</span>
                        </span>
                        <span className="agd-dim agd-wide-only">
                          <Roll>{`last work ${on ? '2026-12-17' : t.last} · ${t.missions + (on ? 1 : 0)} missions in 14 days`}</Roll>
                        </span>
                      </div>
                    )
                  })}
                </Card>
              </div>
            </>
          }
        />
      )}
    </Stage>
  )
}
