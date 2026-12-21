import { Stage } from './kit/stage'
import type { Act } from './kit/act'
import { Collapse } from './kit/motion/Collapse'
import { Roll } from './kit/motion/Roll'
import { App, Card, Note, PaneHead, Past, Say, STAGE, timeline, You } from './shared'

// Story: the Health view lists three signals, each from agency.py's own checks (a log over its cap, rules over their
// cap, a team at rest). At autonomy level 3 the session prepares the safe one alone, in a draft pull request, and never
// merges; the two that change a rule or a team stay for the founder.

type S = { step: number }
const initial: S = { step: 0 }
const poster: S = { step: 4 }

async function script(a: Act<S>) {
  const T = timeline(a as Act<unknown>, 'upkeep')
  a.mark('upkeep')
  for (let i = 1; i <= 4; i++) {
    await T.at(T.beat(i))
    await a.set({ step: i })
  }
  await T.at(T.end)
}

export default function Upkeep() {
  const open = (s: S) => (s.step >= 3 ? 2 : 3)
  return (
    <Stage width={STAGE.width} height={STAGE.height} compact={STAGE.compact} initial={initial} poster={poster} script={script} play="once" className="agd agd--upkeep">
      {(s) => (
        <App
          wide={390}
          tall={96}
          chat={
            <>
              <Past turns={[2, 2]} />
              <You>Morning. What is on today?</You>
              <Collapse open={s.step >= 2} reveal="drop" from="below">
                <Note>Upkeep is due: autonomy 3, the safe fixes only</Note>
              </Collapse>
              <Collapse open={s.step >= 3} reveal="drop" from="below">
                <Say>Archived the design log in a draft pull request. Nothing merged.</Say>
              </Collapse>
              <Collapse open={s.step >= 4} reveal="drop" from="below">
                <Say>Two signals change a rule or a team: they wait for you.</Say>
              </Collapse>
            </>
          }
          pane={
            <>
              <PaneHead open={0} place="Teams" />
              <div className="agd-pane__body" data-crop>
                <Card label={`Health Signals · ${open(s)}`}>
                  <Collapse open={s.step < 3}>
                    <div className="agd-row" data-flash={s.step === 2 || undefined}>
                      <span><b>Design</b> · Log not archived: 41 lines for 30</span>
                      <span className="agd-tag agd-tag--ok">safe</span>
                    </div>
                  </Collapse>
                  <div className="agd-row" data-flash={s.step === 4 || undefined}>
                    <span><b>Copy</b> · Rules too long<span className="agd-wide-only">: 236 lines for 200</span></span>
                    <span className="agd-tag agd-tag--warn">needs you</span>
                  </div>
                  <div className="agd-row" data-flash={s.step === 4 || undefined}>
                    <span><b>Growth</b> · At rest<span className="agd-wide-only"> since Nov 21</span></span>
                    <span className="agd-tag agd-tag--warn">needs you</span>
                  </div>
                </Card>
                <Card label="Autonomy Of The Team Upkeep">
                  <p className="agd-small agd-wide-only">1 See · 2 Propose · 3 Automatic upkeep</p>
                  <p className="agd-body">
                    <Roll>{s.step >= 1 ? '3 · Automatic upkeep' : '2 · Propose'}</Roll>
                  </p>
                  <p className="agd-small">A draft pull request, once a week. It never merges.</p>
                </Card>
              </div>
            </>
          }
        />
      )}
    </Stage>
  )
}
