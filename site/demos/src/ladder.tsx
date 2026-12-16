import { Stage } from './kit/stage'
import type { Act } from './kit/act'
import { Collapse } from './kit/motion/Collapse'
import { Roll } from './kit/motion/Roll'
import { App, Card, PaneHead, Past, Say, STAGE, timeline, You } from './shared'

// Story: a session needs a wording it should not guess. Before anything reaches the founder, Agency looks where the
// answer may already be written: the founder's rules (nothing), then the room, where the copy team answers with its
// source. The session uses the line; in the pane the room gains a thread and To decide still says nothing waits.

type S = { step: number }
const initial: S = { step: 0 }
const poster: S = { step: 5 }

const LINE = 'Your payment did not go through. Nothing was charged.'

async function script(a: Act<S>) {
  const T = timeline(a as Act<unknown>, 'ladder')
  a.mark('ladder')
  await T.at(1000)
  await a.set({ step: 1 })
  await T.at(T.beat(1))
  a.mark('rules')
  await a.set({ step: 2 })
  await T.at(T.beat(2))
  a.mark('room')
  await a.set({ step: 3 })
  await T.at(T.beat(3))
  a.mark('answer')
  await a.set({ step: 4 })
  await T.at(T.beat(4))
  a.mark('never')
  await a.set({ step: 5 })
  await T.at(T.end)
}


export default function Ladder() {
  return (
    <Stage
      width={STAGE.width}
      height={STAGE.height}
      compact={STAGE.compact}
      initial={initial}
      poster={poster}
      script={script}
      play="once"
      className="agd agd--ladder"
    >
      {(s) => (
        <App
          wide={630}
          tall={250}
          chat={
            <>
              <Past turns={[2, 2]} />
              <You>Add the e-mail customers get when a renewal payment fails.</You>
              <Say>Writing the e-mail sent when a Pro renewal payment fails. I need its exact wording.</Say>
              <Collapse open={s.step >= 1} reveal="drop" from="below">
                <div className="agd-trace">
                  <div className="agd-trace__head">
                    <span className="agd-note__who">Agency</span>
                    <span>checks before asking you</span>
                  </div>
                  <Collapse open={s.step >= 2}>
                    <div className="agd-trace__row">
                      <span className="agd-trace__where">Your rules</span>
                      <span className="agd-trace__what agd-dim">nothing on it</span>
                    </div>
                  </Collapse>
                  <Collapse open={s.step >= 3}>
                    <div className="agd-trace__row">
                      <span className="agd-trace__where">Your teams</span>
                      <span className="agd-trace__what">
                        <Roll>{s.step >= 4 ? 'your writing team answered' : 'asked your writing team'}</Roll>
                      </span>
                    </div>
                  </Collapse>
                  <Collapse open={s.step >= 4}>
                    <div className="agd-quote">
                      <p>“{LINE}”</p>
                      <p className="agd-quote__src">
                        <span className="agd-tag agd-tag--ok">from your writing team's rules</span>
                      </p>
                    </div>
                  </Collapse>
                </div>
              </Collapse>
              <Collapse open={s.step >= 5} reveal="drop" from="below">
                <Say>Using that line. Nothing needed you.</Say>
              </Collapse>
            </>
          }
          pane={
            <>
              <PaneHead open={0} place="To Decide" />
              <div className="agd-pane__body" data-crop>
                <Card data={{ 'data-flash': s.step >= 5 || undefined }}>
                  <p className="agd-body">Nothing waits for you.</p>
                  <p className="agd-small">Everything your sessions ask lands here, blocking first.</p>
                </Card>
                <Card label="Latest Answers" className="agd-wide-only">
                  <p className="agd-foot">Name of the yearly plan?</p>
                  <p className="agd-foot agd-dim">Your answer: Pro yearly · predicted: Pro yearly</p>
                  <p className="agd-foot agd-gap">Send the renewal reminder a week before?</p>
                  <p className="agd-foot agd-dim">Your answer: Yes, a week before · predicted: Yes, a week before</p>
                </Card>
              </div>
            </>
          }
        />
      )}
    </Stage>
  )
}
