import { Stage } from './kit/stage'
import type { Act } from './kit/act'
import { Collapse } from './kit/motion/Collapse'
import { Roll } from './kit/motion/Roll'
import { Swap } from './kit/motion/Swap'
import { App, Card, Note, PaneHead, Past, Say, STAGE, timeline, You } from './shared'

// Story: the To Decide place holds two questions, each with the answer the agent predicts on its first button. One
// click on the prediction answers the blocking one; it moves to Answered, scored right, and the session that asked
// gets it at its next turn. The pricing question stays: it is reserved to the founder.

type S = { answered: boolean; got: boolean; said: boolean }
const initial: S = { answered: false, got: false, said: false }
const poster: S = { answered: true, got: true, said: true }

const Q15 = 'Import: keep spreadsheet rows that have no client e-mail?'
const A15 = 'Yes, ask for it before the first invoice'
const REST = { wide: { x: 820, y: 590 }, compact: { x: 290, y: 482 } }

async function script(a: Act<S>) {
  const T = timeline(a as Act<unknown>, 'queue')
  a.mark('queue')
  await T.at(T.beat(1) - 400)
  a.mark('predict')
  await a.move({ at: 'q15-yes', x: 0.84, y: 0.64 }, { duration: 1100 })
  await T.at(T.beat(2) - 300)
  await a.click()
  await T.at(T.beat(2))
  a.mark('answer')
  await a.set({ answered: true })
  await a.wait(500)
  await a.move(REST, { duration: 900 })
  await T.at(T.beat(3))
  a.mark('deliver')
  await a.set({ got: true })
  await T.at(T.beat(3) + 1300)
  await a.set({ said: true })
  await T.at(T.end)
}

export default function Queue() {
  return (
    <Stage
      width={STAGE.width}
      height={STAGE.height}
      compact={STAGE.compact}
      initial={initial}
      poster={poster}
      script={script}
      play="once"
      cursor={{ at: REST, idle: false }}
      className="agd agd--queue"
    >
      {(s) => {
        const open = s.answered ? 1 : 2
        return (
          <App
            wide={390}
            tall={60}
            chat={
              <>
                <Past turns={[2, 2]} />
                <You>Import the client list from the old spreadsheet.</You>
                <Say>Importing your client list. 12 rows have no client e-mail.</Say>
                <Say>I asked you in Agency. The rest of the import goes on.</Say>
                <Collapse open={!s.got}>
                  <div className="agd-wait">
                    <span className="agd-tag agd-tag--warn">Waiting for your answer</span>
                  </div>
                </Collapse>
                <Collapse open={s.got} reveal="drop" from="below">
                  <Note tone="ok">
                    Your answer: Yes<span className="agd-wide-only">, ask for it before the first invoice</span>
                  </Note>
                </Collapse>
                <Collapse open={s.said} reveal="drop" from="below">
                  <Say>
                    Keeping all 12 rows.<span className="agd-wide-only"> Each client is asked for an e-mail before the first invoice.</span>
                  </Say>
                </Collapse>
              </>
            }
            pane={
              <>
                <PaneHead open={open} place="To Decide" />
                <div className="agd-pane__body" data-crop>
                  <Card className="agd-wide-only">
                    <p className="agd-body agd-body--err" data-off={s.answered || undefined}>
                      <Swap id={open}>{s.answered ? '1 question is waiting.' : '2 questions are waiting, 1 blocking a session.'}</Swap>
                    </p>
                    <p className="agd-small agd-wide-only">Everything your sessions ask lands here, blocking first. Sessions keep working; each gets your answer at its next turn.</p>
                  </Card>
                  <Collapse open={!s.answered}>
                    <Card>
                      <div className="agd-q">
                        <p className="agd-meta">
                          <span className="agd-tag agd-tag--no">Blocks a session</span> · onboarding · 4 min ago
                        </p>
                        <p className="agd-body">{Q15}</p>
                        <div className="agd-btns">
                          <span className="agd-btn agd-btn--primary" data-target="q15-yes">
                            {A15}
                          </span>
                          <span className="agd-btn">No, skip the row</span>
                          <span className="agd-btn agd-btn--plain">Other answer</span>
                        </div>
                        <p className="agd-small agd-wide-only">The first button is the recommended answer.</p>
                      </div>
                    </Card>
                  </Collapse>
                  <Card>
                    <div className="agd-q">
                      <p className="agd-meta">
                        <span className="agd-tag agd-tag--warn">Reserved to you</span> · pricing<span className="agd-wide-only"> · 12 min ago</span>
                      </p>
                      <p className="agd-body">A yearly Pro plan with two months free?</p>
                      <div className="agd-btns">
                        <span className="agd-btn agd-btn--primary">Yes, two months free</span>
                        <span className="agd-btn">Monthly only</span>
                        <span className="agd-btn agd-btn--plain agd-wide-only">Other answer</span>
                      </div>
                      <p className="agd-small agd-wide-only">Reserved: confirmed on its own, never in bulk.</p>
                    </div>
                  </Card>
                  <Collapse open={s.answered} reveal="drop">
                    <Card label="Answered" className="agd-answered">
                      <p className="agd-foot agd-wide-only">{Q15}</p>
                      <p className="agd-foot agd-dim">
                        Your answer: {A15}
                      </p>
                      <p className="agd-foot agd-dim">
                        <span className="agd-tag agd-tag--ok">prediction right</span> · <Roll>{s.said ? 'received by the session' : 'on its way to the session'}</Roll>
                      </p>
                    </Card>
                  </Collapse>
                </div>
              </>
            }
          />
        )
      }}
    </Stage>
  )
}
