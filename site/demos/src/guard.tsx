import { Stage } from './kit/stage'
import type { Act } from './kit/act'
import { Collapse } from './kit/motion/Collapse'
import { Roll } from './kit/motion/Roll'
import { States } from './kit/motion/States'
import { Swap } from './kit/motion/Swap'
import { App, Card, Note, PaneHead, Past, Say, STAGE, Tool, timeline, VIEW, You } from './shared'

// Story: a session finishes a feature and runs a release command. Agency's guard holds it before it runs and the
// session asks the founder a production question, reserved: it takes two clicks, never a bulk answer. The yes reaches
// the session, the release runs once, and the next one will need a new yes.

type S = { tried: boolean; held: boolean; asked: boolean; confirm: boolean; answered: boolean; got: boolean; ran: boolean }
const initial: S = { tried: false, held: false, asked: false, confirm: false, answered: false, got: false, ran: false }
const poster: S = { tried: true, held: true, asked: true, confirm: true, answered: true, got: true, ran: true }

const CMD = 'git push origin main'
const Q = 'Release the plan picker and card payment to your customers?'
const REST = { wide: { x: 1000, y: 600 }, compact: { x: 300, y: 486 } }

async function script(a: Act<S>) {
  const T = timeline(a as Act<unknown>, 'guard')
  a.mark('guard')
  await T.at(900)
  await a.set({ tried: true })
  await T.at(T.beat(1))
  a.mark('held')
  await a.set({ held: true })
  await T.at(T.beat(2))
  a.mark('asked')
  await a.set({ asked: true })
  await T.at(T.beat(3) - 900)
  await a.move({ at: 'q17-yes', x: 0.8, y: 0.64 }, { duration: 900 })
  await T.at(T.beat(3))
  a.mark('confirm')
  await a.click()
  await a.set({ confirm: true })
  await a.wait(700)
  await a.move({ at: 'q17-confirm', x: 0.84, y: 0.64 }, { duration: 650 })
  await T.at(T.beat(4) - 500)
  await a.click()
  await T.at(T.beat(4))
  a.mark('ran')
  await a.set({ answered: true })
  await a.move(REST, { duration: 900 })
  await T.at(T.beat(4) + 1000)
  await a.set({ got: true })
  await T.at(T.beat(4) + 2000)
  await a.set({ ran: true })
  await T.at(T.end)
}

export default function Guard() {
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
      className="agd agd--guard"
    >
      {(s) => (
        <App
          wide={590}
          tall={140}
          chat={
            <>
              <Past turns={[2, 2]} />
              <You>Ship the new plans when they are ready.</You>
              <Say>The plan picker and card payment are ready. All checks pass. Releasing.</Say>
              <Collapse open={s.tried} reveal="drop" from="below">
                <Tool cmd={CMD}>
                  <Collapse open={s.held}>
                    <div className="agd-tool__out">
                      <span className="agd-tag agd-tag--no">Held by Agency</span> Nothing goes live without your yes.
                    </div>
                  </Collapse>
                </Tool>
              </Collapse>
              <Collapse open={s.asked} reveal="drop" from="below">
                <Say>Asked you in Agency.</Say>
              </Collapse>
              <Collapse open={s.got} reveal="drop" from="below">
                <Note tone="ok">Your yes: one release, within the hour.</Note>
              </Collapse>
              <Collapse open={s.ran} reveal="drop" from="below">
                <Tool cmd={CMD}>
                  <div className="agd-tool__out">
                    <span className="agd-tag agd-tag--ok">Ran</span> Released. The next release needs a new yes.
                  </div>
                </Tool>
              </Collapse>
            </>
          }
          pane={
            <>
              <PaneHead open={s.asked && !s.answered ? 1 : 0} place="To Decide" />
              <div className="agd-pane__body" data-crop>
                {/* On a phone the question takes the summary's place while it waits, so its buttons stay in view */}
                <Collapse open={!VIEW.compact || !(s.asked && !s.answered)}>
                  <Card>
                    <p className="agd-body">
                      <Swap id={s.asked && !s.answered ? 'one' : 'none'}>{s.asked && !s.answered ? '1 question is waiting.' : 'Nothing waits for you.'}</Swap>
                    </p>
                    <p className="agd-small agd-wide-only">Everything your sessions ask lands here, blocking first.</p>
                  </Card>
                </Collapse>
                <Collapse open={s.asked && !s.answered} reveal="drop">
                  <Card>
                    <div className="agd-q">
                      <p className="agd-meta">
                        <span className="agd-tag agd-tag--warn">Reserved to you</span> · production · just now
                      </p>
                      <p className="agd-body">{Q}</p>
                      <div className="agd-btns">
                        <States
                          value={s.confirm ? 'confirm' : 'ask'}
                          align="start"
                          className="agd-btnset"
                          states={{
                            ask: (
                              <span className="agd-btnrow">
                                <span className="agd-btn agd-btn--primary" data-target="q17-yes">
                                  Yes
                                </span>
                                <span className="agd-btn">Not now</span>
                                <span className="agd-btn agd-btn--plain">Other answer</span>
                              </span>
                            ),
                            confirm: (
                              <span className="agd-btnrow">
                                <span className="agd-btn agd-btn--primary" data-target="q17-confirm">
                                  Confirm: Yes
                                </span>
                                <span className="agd-btn agd-btn--plain">Cancel</span>
                              </span>
                            ),
                          }}
                        />
                      </div>
                      <p className="agd-small">Reserved: confirmed on its own, never in bulk.</p>
                    </div>
                  </Card>
                </Collapse>
                <Collapse open={s.answered} reveal="drop">
                  <Card label="Answered">
                    <p className="agd-foot">{Q}</p>
                    <p className="agd-foot agd-dim">
                      Your answer: Yes · <Roll>{s.got ? 'received by the session' : 'on its way to the session'}</Roll>
                    </p>
                  </Card>
                </Collapse>
                <Card label="Latest Answers">
                  <p className="agd-foot">Label on the plan picker button?</p>
                  <p className="agd-foot agd-dim">Your answer: Choose this plan · predicted: Choose this plan</p>
                  <p className="agd-foot agd-gap">Show yearly prices first?</p>
                  <p className="agd-foot agd-dim">Your answer: No, monthly first · predicted: No, monthly first</p>
                </Card>
              </div>
            </>
          }
        />
      )}
    </Stage>
  )
}
