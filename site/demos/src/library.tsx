import { Stage } from './kit/stage'
import type { Act } from './kit/act'
import { Collapse } from './kit/motion/Collapse'
import { App, Card, PaneHead, Past, Say, STAGE, timeline, Tool, You } from './shared'

// Story: a designer turns their taste into a disk. Export is a dry run first and prints the disk as `agency.py disk
// export` does: the brain lines that go on it, what is left out, and what was scrubbed (here, one line marked
// personal). They write it from their own terminal and share the folder in a repository tagged agency-disk. The pane
// is the Learning place's summary, as the mod draws it: the brain the disk is taken from.

type S = { step: number }
const initial: S = { step: 0 }
const poster: S = { step: 4 }

async function script(a: Act<S>) {
  const T = timeline(a as Act<unknown>, 'library')
  a.mark('library')
  for (let i = 1; i <= 4; i++) {
    await T.at(T.beat(i))
    await a.set({ step: i })
  }
  await T.at(T.end)
}

const CMD = 'python3 .agency/agency.py disk export ~/disks/lena-disk --id lena-design --name "Lena, Product Design" --type craft'

export default function Library() {
  return (
    <Stage width={STAGE.width} height={STAGE.height} compact={STAGE.compact} initial={initial} poster={poster} script={script} play="once" className="agd agd--library">
      {(s) => (
        <App
          wide={640}
          tall={150}
          chat={
            <>
              <Past turns={[2]} />
              <You>Put my design taste on a disk.</You>
              <Collapse open={s.step >= 1} reveal="drop" from="below">
                <Tool cmd={CMD}>
                  <div className="agd-tool__out">
                    Disk export: Lena, Product Design (craft disk, id lena-design)
                    <br />=== brain.md ===
                    <br />- [taste] An empty screen shows one next step and nothing else.
                    <br />- [rule] Every state is drawn before the happy path.
                    <Collapse open={s.step >= 2}>
                      <span className="agd-wide-only">Left out: logs, memory, the chief of staff, the queue, the ledgers, the room.<br /></span>
                      <b>Scrubbed: 1 line marked personal or private dropped.</b>
                      <br />Nothing written (dry run).
                    </Collapse>
                  </div>
                </Tool>
              </Collapse>
              <Collapse open={s.step >= 3} reveal="drop" from="below">
                <Say>Read it all, then add --yes in your own terminal.</Say>
              </Collapse>
              <Collapse open={s.step >= 4} reveal="drop" from="below">
                <Say>Share the folder in a repository tagged agency-disk: the Disk Library lists it.</Say>
              </Collapse>
            </>
          }
          pane={
            <>
              <PaneHead open={0} place="Learning" />
              <div className="agd-pane__body" data-crop>
                <Card label="The System At A Glance">
                  <div className="agd-row"><span>To decide</span><span className="agd-dim">nothing waits</span></div>
                  <div className="agd-row" data-flash={s.step === 1 || undefined}><span>Brain</span><span>24 lines in the core</span></div>
                  <div className="agd-row agd-wide-only"><span>Predictions</span><span className="agd-dim">62 judged · 2 domains earned</span></div>
                </Card>
              </div>
            </>
          }
        />
      )}
    </Stage>
  )
}
