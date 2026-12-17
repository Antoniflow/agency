import { Stage } from './kit/stage'
import type { Act } from './kit/act'
import { Collapse } from './kit/motion/Collapse'
import { Roll } from './kit/motion/Roll'
import { App, Card, PaneHead, Past, Say, STAGE, timeline, Tool, You } from './shared'

// Story: the founder wants to build on Base. The session shows what Disk 01 would add (a dry run writes nothing); the
// founder inserts it from their own terminal; the Teams place gains the disk's teams, and its reserved domains join
// the founder's. The files and domains are those `agency.py disk insert variants/base` prints.

type S = { step: number }
const initial: S = { step: 0 }
const poster: S = { step: 4 }
const BASE = ['Contracts', 'Wallets', 'Payments']

async function script(a: Act<S>) {
  const T = timeline(a as Act<unknown>, 'disk')
  a.mark('disk')
  for (let i = 1; i <= 4; i++) {
    await T.at(T.beat(i))
    await a.set({ step: i })
  }
  await T.at(T.end)
}

export default function Disk() {
  return (
    <Stage width={STAGE.width} height={STAGE.height} compact={STAGE.compact} initial={initial} poster={poster} script={script} play="once" className="agd agd--disk">
      {(s) => (
        <App
          wide={430}
          tall={110}
          chat={
            <>
              <Past turns={[2]} />
              <You>We are moving the payments onchain, on Base.</You>
              <Collapse open={s.step >= 1} reveal="drop" from="below">
                <Tool cmd="python3 .agency/agency.py disk insert ~/disks/base">
                  <div className="agd-tool__out">
                    Disk 01 Base (domain disk, version 0.1.0)
                    <br />+ .claude/agents/contracts.md
                    <br /><span className="agd-wide-only">+ .claude/agents/payments.md<br /></span>+ reserved domains mainnet, keys, funds, upgrades, tokens
                    <br />Nothing written (dry run).
                  </div>
                </Tool>
              </Collapse>
              <Collapse open={s.step >= 2} reveal="drop" from="below">
                <Say>To insert it, add --yes in your own terminal.</Say>
              </Collapse>
              <Collapse open={s.step >= 3} reveal="drop" from="below">
                <Say>Disk 01 is in. Contracts, wallets and payments start from what a Base team knows.</Say>
              </Collapse>
            </>
          }
          pane={
            <>
              <PaneHead open={0} place="Teams" />
              <div className="agd-pane__body" data-crop>
                <Card label="Product · 3 Active">
                  <p className="agd-small">Design, copy, back end</p>
                </Card>
                <Collapse open={s.step >= 3} reveal="drop">
                  <Card label="From Disk 01 · 9 Teams" data={{ 'data-flash': s.step === 3 || undefined }}>
                    {BASE.map((t) => (
                      <div key={t} className="agd-row">
                        <b>{t}</b>
                        <span className="agd-dim">no work yet</span>
                      </div>
                    ))}
                    <p className="agd-small agd-dim">and onchain UX, onchain data, security, product, growth, distribution</p>
                  </Card>
                </Collapse>
                <Collapse open={s.step >= 4} reveal="drop">
                  <Card label="Reserved To You">
                    <p className="agd-small">
                      money, legal, pricing, production, irreversible
                      <Roll>{s.step >= 4 ? ', mainnet, keys, funds, upgrades, tokens' : ''}</Roll>
                    </p>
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
