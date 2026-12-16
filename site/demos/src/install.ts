import { installVirtualClock } from './kit/clock'

// Runs before React and the scenes are evaluated (main.tsx imports it first), so every timer, animation frame and
// CSS transition the scenes start belongs to one virtual clock. Only the driver moves it: live, by the real elapsed
// time while playing; when seeking, frame by frame on a fixed grid, so any frame renders the same every time.
// This page holds one scene and nothing else, so freezing its clock freezes nothing that should move.

// Reduced motion is the driver's call, not the parts': with it, the scene never plays, and each step the visitor asks
// for is reached out of sight and shown as a still. So the parts always see a motion-allowed page, and the visitor's
// own preference is kept here for the driver.
const realMatchMedia = window.matchMedia.bind(window)
export const prefersReduced = realMatchMedia('(prefers-reduced-motion: reduce)').matches
window.matchMedia = (q: string) => (/prefers-reduced-motion/.test(q) ? realMatchMedia('not all') : realMatchMedia(q))

export const native = {
  raf: window.requestAnimationFrame.bind(window),
  now: performance.now.bind(performance),
}

// The driver decides when the scene plays, so the stage always counts as on screen and the tab as visible. It says
// so when the driver releases it, after a short pre-roll in which the parts' own entrances finish, so the scene's
// first frame is its settled opening. A disconnected observer stays silent, so an unmounted stage never starts again.
export const onScreen = {
  hold: true,
  pending: [] as (() => void)[],
  release() {
    this.hold = false
    const fire = this.pending.splice(0)
    fire.forEach((f) => f())
  },
}
class OnScreen {
  private live = true
  constructor(private cb: IntersectionObserverCallback) {}
  observe(target: Element) {
    const fire = () => {
      if (this.live) this.cb([{ isIntersecting: true, intersectionRatio: 1, target } as unknown as IntersectionObserverEntry], this as unknown as IntersectionObserver)
    }
    if (onScreen.hold) onScreen.pending.push(fire)
    else Promise.resolve().then(fire)
  }
  unobserve() {}
  disconnect() {
    this.live = false
  }
  takeRecords() {
    return []
  }
}
;(window as unknown as { IntersectionObserver: unknown }).IntersectionObserver = OnScreen
Object.defineProperty(document, 'hidden', { configurable: true, get: () => false })

let layoutQueued = false
export const vclock = installVirtualClock({
  fps: 60,
  epoch: Date.UTC(2026, 11, 16, 9, 0, 0),
  // Measurements the stage asks for while the clock is still run at once, on the next real frame
  onLayout: () => {
    if (layoutQueued) return
    layoutQueued = true
    native.raf(() => {
      layoutQueued = false
      if (!busy.now) void vclock.flushLayout()
    })
  },
})

// Size observers on the same clock. A native ResizeObserver reports at the browser's own paint, which falls between
// virtual frames at a different place on every run, so a part that measures itself on resize (a Swap, a Roll) would
// start its easing a frame early or late. This one checks its boxes once per virtual frame and reports a change in
// that frame, so the same frame always sees the same sizes.
type Watch = { cb: ResizeObserverCallback; obs: VirtualResizeObserver; sizes: Map<Element, string> }
const watches = new Set<Watch>()
class VirtualResizeObserver {
  private w: Watch
  constructor(cb: ResizeObserverCallback) {
    this.w = { cb, obs: this, sizes: new Map() }
  }
  observe(el: Element) {
    this.w.sizes.set(el, '')
    watches.add(this.w)
  }
  unobserve(el: Element) {
    this.w.sizes.delete(el)
  }
  disconnect() {
    this.w.sizes.clear()
    watches.delete(this.w)
  }
}
const sizeOf = (el: Element) => {
  const r = el.getBoundingClientRect()
  return `${r.width},${r.height}`
}
const checkSizes = () => {
  for (const w of Array.from(watches)) {
    const changed: ResizeObserverEntry[] = []
    for (const [el, was] of w.sizes) {
      const now = sizeOf(el)
      if (now === was) continue
      w.sizes.set(el, now)
      const r = el.getBoundingClientRect()
      changed.push({ target: el, contentRect: r, borderBoxSize: [], contentBoxSize: [], devicePixelContentBoxSize: [] } as unknown as ResizeObserverEntry)
    }
    if (changed.length) {
      try {
        w.cb(changed, w.obs as unknown as ResizeObserver)
      } catch (e) {
        console.error(e)
      }
    }
  }
}
;(window as unknown as { ResizeObserver: unknown }).ResizeObserver = VirtualResizeObserver
// requestAnimationFrame is the virtual one from here on: this runs once in every virtual frame
const watchFrame = () => {
  checkSizes()
  window.requestAnimationFrame(watchFrame)
}
window.requestAnimationFrame(watchFrame)

/** Set while the driver is moving the clock, so a layout flush never runs inside a step. */
export const busy = { now: false }
