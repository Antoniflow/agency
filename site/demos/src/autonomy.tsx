import { Stage } from './kit/stage'
import type { Act } from './kit/act'
import { Collapse } from './kit/motion/Collapse'
import { Roll } from './kit/motion/Roll'
import { Icon } from './kit/parts/Icon'
import { App, Card, Note, PaneHead, Past, Say, STAGE, timeline, You } from './shared'

// Story: the Learning place lists each domain with the record of its predictions. Two answers come in, both
// predicted right, the second asked blind. Design reaches five right in a row, two of them blind, and decides alone,
// with random audits. The domains reserved to the founder stay locked whatever their record.
//
// Every number on screen comes from the table below and the two answers: the rule is agency.py's (5 in a row,
// 2 of them blind, a Wilson lower bound of at least 0.5: 7 right of 8 gives 0.53).

const STREAK = 5
type Dom = { name: string; right: number; judged: number; streak: number; blind: number[]; reserved?: boolean; wide?: boolean }
const DOMAINS: Dom[] = [
  { name: 'design', right: 5, judged: 6, streak: 3, blind: [1] },
    { name: 'copy', right: 3, judged: 4, streak: 2, blind: [0], wide: true },
  { name: 'pricing', right: 2, judged: 3, streak: 1, blind: [], reserved: true },
  { name: 'money', right: 2, judged: 2, streak: 2, blind: [], reserved: true },
  { name: 'legal', right: 1, judged: 2, streak: 1, blind: [], reserved: true },
  { name: 'production', right: 2, judged: 2, streak: 2, blind: [], reserved: true },
]
// The two answers that come in, both right, for design: the first shown, the second asked blind
const ANSWERS = [{ blind: false }, { blind: true }]

type S = { k: number; earned: boolean; audit: boolean; decided: boolean; locks: boolean }
const initial: S = { k: 0, earned: false, audit: false, decided: false, locks: false }
const poster: S = { k: 2, earned: true, audit: true, decided: true, locks: true }

function model(s: S) {
  return DOMAINS.map((d) => {
    if (d.name !== 'design') return { ...d, earned: false }
    const blind = [...d.blind]
    ANSWERS.slice(0, s.k).forEach((x, i) => x.blind && blind.push(d.streak + i))
    return { ...d, right: d.right + s.k, judged: d.judged + s.k, streak: d.streak + s.k, blind, earned: s.earned }
  })
}

async function script(a: Act<S>) {
  const T = timeline(a as Act<unknown>, 'autonomy')
  a.mark('autonomy')
  await T.at(T.beat(1))
  a.mark('right')
  await a.set({ k: 1 })
  await T.at(T.beat(2))
  a.mark('blind')
  await a.set({ k: 2 })
  await T.at(T.beat(2) + 1400)
  await a.set({ earned: true })
  await T.at(T.beat(3))
  a.mark('audit')
  await a.set({ audit: true })
  await T.at(T.beat(3) + 900)
  await a.set({ decided: true })
  await T.at(T.beat(4))
  a.mark('locked')
  await a.set({ locks: true })
  await T.at(T.end)
}

export default function Autonomy() {
  return (
    <Stage
      width={STAGE.width}
      height={STAGE.height}
      compact={STAGE.compact}
      initial={initial}
      poster={poster}
      script={script}
      play="once"
      className="agd agd--autonomy"
    >
      {(s) => {
        const doms = model(s)
        const right = doms.reduce((n, d) => n + d.right, 0)
        const judged = doms.reduce((n, d) => n + d.judged, 0)
        return (
          <App
            wide={390}
            tall={96}
            chat={
              <>
                <Past turns={[2, 2]} />
                <You>Finish the settings page.</You>
                <Say>Building the settings page. Two design questions went to you.</Say>
                <Collapse open={s.k >= 1} reveal="drop" from="below">
                  <Note tone="ok">Design: your answer matched its prediction</Note>
                </Collapse>
                <Collapse open={s.k >= 2} reveal="drop" from="below">
                  <Note tone="ok">
                    Design, <span className="agd-tag agd-tag--blind">asked blind</span>: its guess was hidden, your answer matched it
                  </Note>
                </Collapse>
                <Collapse open={s.decided} reveal="drop" from="below">
                  <Say>Decided for you: the settings page uses the invoice header.</Say>
                </Collapse>
              </>
            }
            pane={
              <>
                <PaneHead open={0} place="Learning" />
                <div className="agd-pane__body" data-crop>
                  <Card label="Predictions Of Your Answers, By Domain">
                    <p className="agd-body">
                      <Roll>{`${right} right of ${judged}`}</Roll>
                    </p>
                    {doms.map((d) => {
                      const n = Math.min(d.streak, STREAK)
                      return (
                        <div
                          key={d.name}
                          className={`agd-dom${d.wide ? ' agd-wide-only' : ''}`}
                          data-earned={d.earned || undefined}
                          data-reserved={d.reserved || undefined}
                          data-lit={(d.reserved && s.locks) || undefined}
                        >
                          <div className="agd-dom__line">
                            <span className="agd-dom__name">{d.name}</span>
                            <span className="agd-dim">
                              <Roll>{`${d.right} of ${d.judged}`}</Roll>
                            </span>
                            <span className="agd-streak" aria-label={`streak ${n} of ${STREAK}`}>
                              {Array.from({ length: STREAK }, (_, i) => (
                                <i key={i} data-on={i < n || undefined} data-blind={(i < n && d.blind.includes(i)) || undefined} />
                              ))}
                            </span>
                          </div>
                          <div className="agd-dom__state">
                            {d.reserved ? (
                              <span className="agd-tag agd-tag--warn">
                                <Icon name="lock" size={12} filled /> reserved to you
                              </span>
                            ) : d.earned ? (
                              <span className="agd-tag agd-tag--ok">decides alone</span>
                            ) : (
                              <span className="agd-dim">
                                <Roll>{`streak ${n} of ${STREAK}`}</Roll>
                              </span>
                            )}
                          </div>
                          {d.name === 'design' ? (
                            <Collapse open={s.audit} className="agd-audit-row">
                              <span className="agd-audit" data-on={s.audit || undefined}>
                                Audited at random: about 1 in 5 of its choices
                              </span>
                            </Collapse>
                          ) : null}
                        </div>
                      )
                    })}
                  </Card>
                  <p className="agd-small agd-legend agd-wide-only">
                    <i className="agd-key" /> right <i className="agd-key agd-key--blind" /> right, asked blind
                  </p>
                </div>
              </>
            }
          />
        )
      }}
    </Stage>
  )
}
