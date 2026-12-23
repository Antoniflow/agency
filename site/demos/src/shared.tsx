import type { ReactNode } from 'react'
import type { Act } from './kit/act'
import { clock } from './kit/clock'
import { Bar } from './kit/window'
import { Roll } from './kit/motion/Roll'
import { byId, COMPACT, COMPACT_BELOW, PACE, WIDE } from './meta'

// The parts every scene shares: a code agent's window with the chat on the left and the Agency pane on the right
// (stacked on a phone), drawn in the site's 1-bit grammar: ink title bars, a grey frame, paper panes, square corners.
// The app is generic: no maker's name or mark, only the project's folder.

/** Which design the driver is drawing; set before each render, read by a scene that leaves a card out on a phone. */
export const VIEW = { compact: false }

/** The stage's design size. The driver sets it once, before the first render, for the page or the film. */
export const STAGE = { width: WIDE.width, height: WIDE.height, compact: { below: COMPACT_BELOW, ...COMPACT } }

/**
 * The scene's clock, started on the script's first line. `at(ms)` waits until that much authored time has passed, so
 * every beat lands at the time meta.ts gives it, whatever the moves before it took. The driver (main.tsx) reads the
 * start to tell scene time.
 */
export function timeline(a: Act<unknown>, id: string) {
  const t0 = clock.now()
  const host = window as unknown as { __agdBegin?: (t0: number) => void }
  host.__agdBegin?.(t0)
  const meta = byId(id)!
  // Scripts are written on the authored times; the beats and every wait between them stretch by PACE together
  const beat = (i: number) => meta.beats[i].at / PACE
  const at = async (ms: number) => {
    const d = ms * PACE - (clock.now() - t0)
    if (d > 0) await a.wait(d)
  }
  return { at, beat, end: meta.duration / PACE }
}

/** The window. `split` is the chat column's width (wide) or the chat strip's height (compact). */
export function App({ chat, pane, wide, tall }: { chat: ReactNode; pane: ReactNode; wide: number; tall: number }) {
  return (
    <div className="agd-app" data-nochat={tall === 0 || undefined} style={{ ['--chat-w' as string]: `${wide}px`, ['--chat-h' as string]: `${tall}px` }}>
      <div className="agd-app__bar">
        <span>~/fernbill</span>
      </div>
      <div className="agd-app__body">
        <section className="agd-chat" aria-label="Chat with the session">
          <div className="agd-chat__feed" data-crop>{chat}</div>
          <div className="agd-chat__composer">
            <span>Reply to the session</span>
          </div>
        </section>
        <section className="agd-pane" aria-label="Agency pane">
          {pane}
        </section>
      </div>
    </div>
  )
}

const PLACES = ['In Progress', 'To Do', 'To Decide', 'Teams', 'Learning'] as const
export type Place = (typeof PLACES)[number]

/** The pane's top, as the mod draws it: its name, whether it is on, how many questions wait, then the five places. */
export function PaneHead({ open, place }: { open: number; place: Place }) {
  return (
    <>
      <div className="agd-pane__bar">Agency · Fernbill</div>
      <div className="agd-pane__head">
        <span className="agd-tag agd-tag--ok">● On since Nov 24</span>
        <span className="agd-tag agd-tag--warn" data-on={open > 0 || undefined}>
          <Roll>{`${open} to decide`}</Roll>
        </span>
      </div>
      <nav className="agd-places" aria-label="Places">
        {PLACES.map((p) => (
          <span key={p} data-on={p === place || undefined}>
            {p}
            {p === 'To Decide' && open > 0 ? (
              <b>
                <Roll>{String(open)}</Roll>
              </b>
            ) : null}
          </span>
        ))}
      </nav>
    </>
  )
}

/** Earlier turns: shapes, not words, so the eye lands on the last exchange. Each number is one turn's lines. */
export function Past({ turns = [3] }: { turns?: number[] }) {
  return (
    <div className="agd-past" aria-hidden>
      {turns.map((lines, t) => (
        <div key={t} className="agd-past__turn">
          <div className="agd-you">
            <Bar w={t % 2 ? 140 : 190} h={9} tone={2} />
          </div>
          {Array.from({ length: lines }, (_, i) => (
            <Bar key={i} w={(i + t) % 3 === 1 ? '58%' : (i + t) % 3 === 2 ? '72%' : '86%'} h={8} tone={2} />
          ))}
        </div>
      ))}
    </div>
  )
}

/** A message the founder typed, as the chat shows it. */
export function You({ children }: { children: ReactNode }) {
  return <p className="agd-you agd-you--text">{children}</p>
}

export function Say({ children, data }: { children: ReactNode; data?: Record<string, unknown> }) {
  return (
    <p className="agd-say" {...data}>
      {children}
    </p>
  )
}

/** A line Agency hands the session, in the machine voice. */
export function Note({ children, tone }: { children: ReactNode; tone?: 'ok' | 'no' | 'warn' }) {
  return (
    <div className="agd-note">
      <span className="agd-note__who">Agency</span>
      <span className="agd-note__text" data-tone={tone}>
        {children}
      </span>
    </div>
  )
}

/** A command the session runs, with what came back. */
export function Tool({ cmd, children }: { cmd: string; children?: ReactNode }) {
  return (
    <div className="agd-tool">
      <div className="agd-tool__cmd">
        <span className="agd-tool__kind">Bash</span>
        <code>{cmd}</code>
      </div>
      {children}
    </div>
  )
}

export function Card({ label, children, className, data }: { label?: string; children: ReactNode; className?: string; data?: Record<string, unknown> }) {
  return (
    <div className={`agd-card${className ? ` ${className}` : ''}`} {...data}>
      {label ? <div className="agd-label">{label}</div> : null}
      {children}
    </div>
  )
}

/** Plural as the mod writes it. */
export const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`
