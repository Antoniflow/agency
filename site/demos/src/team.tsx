import { Stage } from './kit/stage'
import type { Act } from './kit/act'
import { Collapse } from './kit/motion/Collapse'
import { Roll } from './kit/motion/Roll'
import { App, Card, Note, PaneHead, Past, Say, STAGE, timeline, You } from './shared'

// Story: one loop. The founder gives one direction to the orchestrator, their main session. It turns it into a brief
// with only the context that matters and opens one session per part, each with the team that owns it; the sessions
// run side by side, and the price, reserved to the founder, goes to the queue. The orchestrator merges the deliveries
// and checks them against the brief, then each team keeps what it learned.

type S = { step: number }
const initial: S = { step: 0 }
const poster: S = { step: 4 }

const PARTS = [
  { id: 'design', what: 'the yearly toggle' },
  { id: 'copy', what: 'the plan wording' },
  { id: 'billing', what: 'the yearly charge' },
  { id: 'backend', what: 'the plan in the API' },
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
                <Say>Brief written from what matters. One session per part: design, copy, billing and back end.</Say>
              </Collapse>
              <Collapse open={s.step >= 2} reveal="drop" from="below">
                <Note tone="warn">The yearly price is reserved to you: asked in Agency</Note>
              </Collapse>
              <Collapse open={s.step >= 3} reveal="drop" from="below">
                <Say>All four delivered. Merged and checked against the brief: one pull request for your review.</Say>
              </Collapse>
              <Collapse open={s.step >= 4} reveal="drop" from="below">
                <Note tone="ok">Each team kept what it learned in its own rules and log</Note>
              </Collapse>
            </>
          }
          pane={
            <>
              <PaneHead open={s.step >= 2 ? 1 : 0} place="In Progress" />
              <div className="agd-pane__body" data-crop>
                <Card>
                  <p className="agd-body">
                    <b>Yearly plan</b> · <Roll>{s.step >= 3 ? 'merged and checked' : s.step >= 1 ? '4 sessions side by side' : 'writing the brief'}</Roll>
                  </p>
                </Card>
                <Collapse open={s.step >= 1} reveal="drop" from="below">
                <Card label="Sessions">
                  {PARTS.map((p) => {
                    const state = s.step >= 4 ? 'learned' : s.step >= 3 ? 'delivered' : s.step >= 2 ? 'working' : 'brief in'
                    return (
                      <div key={p.id} className="agd-row" data-flash={s.step === 1 || s.step === 4 || undefined}>
                        <span>
                          <b>{p.id}</b> <span className={`agd-tag ${s.step >= 3 ? 'agd-tag--ok' : ''}`}><Roll>{state}</Roll></span>
                        </span>
                        <span className="agd-dim agd-wide-only">{s.step >= 4 ? `${p.id} rules and log updated` : `${p.id} team · ${p.what}`}</span>
                      </div>
                    )
                  })}
                </Card>
                </Collapse>
              </div>
            </>
          }
        />
      )}
    </Stage>
  )
}
