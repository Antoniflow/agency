// The demos' runtime. Each demo is a pure function of one clock, T in seconds: render(T) puts every part where the
// model says it is at T, with no timers and no randomness, so a headless browser can seek to any frame and get the
// same picture every time. window.agencyDemos[id] exposes { duration, marks, seek(t), play(), pause() }.
// Inlined by build.mjs after the kit (iso, translateAlong, ...) and the DEFS table.

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ease = (u) => { u = clamp(u); return u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2; };
const easeOut = (u) => 1 - Math.pow(1 - clamp(u), 3);
const span = (T, a, d) => clamp((T - a) / d);
const lerp = (a, b, u) => a + (b - a) * u;
const lerp3 = (a, b, u) => [lerp(a[0], b[0], u), lerp(a[1], b[1], u), lerp(a[2], b[2], u)];
const shift = (P, p) => { const o = iso([0, 0, 0], P), q = iso(p, P); return [q[0] - o[0], q[1] - o[1]]; };
const moveTo = (el, P, p) => { const [x, y] = iso(p, P); el.setAttribute("transform", "translate(" + x.toFixed(2) + " " + y.toFixed(2) + ")"); };
const moveBy = (el, P, d) => { const [x, y] = shift(P, d); el.setAttribute("transform", "translate(" + x.toFixed(2) + " " + y.toFixed(2) + ")"); };

const RENDER = {};

// Fig 1: balls on a cascade of trays.
RENDER.ladder = function (svg, D) {
  const slots = {};
  svg.querySelectorAll("[data-slot]").forEach((g) => { slots[g.getAttribute("data-slot")] = g; });
  const pool = svg.querySelector("[data-pool]");
  const balls = Array.from(svg.querySelectorAll("[data-ball]"));
  const gates = Array.from(svg.querySelectorAll("[data-gate]"));
  const P = D.P;
  return function (T, step, marks) {
    let asked = 0, you = 0;
    D.balls.forEach((b, i) => {
      const el = balls[i], seg = b.seg;
      if (T < seg[0].t0) { if (el.parentNode !== pool) pool.appendChild(el); el.style.opacity = 0; return; }
      asked += 1;
      let s = seg[seg.length - 1];
      for (const g of seg) { if (T < g.t1) { s = g; break; } }
      const u = clamp((T - s.t0) / (s.t1 - s.t0));
      let p;
      if (s.kind === "fall") p = [lerp(s.from[0], s.to[0], u), lerp(s.from[1], s.to[1], u), s.from[2] + (s.to[2] - s.from[2]) * u * u];
      else if (s.kind === "rolle") p = lerp3(s.from, s.to, ease(u));
      else if (s.kind === "rolld") p = lerp3(s.from, s.to, easeOut(u));
      else p = lerp3(s.from, s.to, u);
      el.style.opacity = s.kind === "appear" ? u.toFixed(2) : 1;
      const home = slots[s.slot];
      if (el.parentNode !== home) home.appendChild(el);
      moveTo(el, P, p);
      if (b.stop === 3 && T >= seg[seg.length - 1].t1) you += 1;
    });
    gates.forEach((g, i) => {
      let open = 0;
      for (const [a, b] of D.gates[i]) open = Math.max(open, ease(span(T, a, 0.45)) * (1 - ease(span(T, b, 0.55))));
      moveBy(g, P, [0, 0, 13 * open]);
    });
    if (step === marks.length - 1) return asked + " asked · " + you + " reached you";
    return null;
  };
};

// Fig 2: an editor, a chat and the pane, on a monitor.
RENDER.queue = function (svg, D) {
  const TL = D.TL;
  const q = (s) => svg.querySelector(s);
  const code = Array.from(svg.querySelectorAll("[data-code] [data-w]"));
  const bubbles = Array.from(svg.querySelectorAll("[data-bubble]"));
  const cards = { A: q('[data-card="A"]'), B: q('[data-card="B"]') };
  const rows = { A: q('[data-row="A"]'), B: q('[data-row="B"]') };
  const chips = { A: q('[data-chip="A"]'), B: q('[data-chip="B"]') };
  const ring = q('[data-ring="A"]');
  const dots = Array.from(svg.querySelectorAll("[data-dot]"));
  const empty = q("[data-empty]"), cursor = q("[data-cursor]");
  const slot = D.CARD_H + 4;
  const spots = { A: D.chip, B: D.chip, away: D.away, home: D.rest };
  return function (T, step) {
    const n = code.length;
    code.forEach((r, i) => {
      const a = TL.codeFrom + (i * (TL.codeTo - TL.codeFrom)) / n;
      r.setAttribute("width", (+r.getAttribute("data-w") * clamp((T - a) / ((TL.codeTo - TL.codeFrom) / n))).toFixed(2));
    });
    bubbles.forEach((b, i) => {
      const u = ease(span(T, TL.bubbles[i], 0.45));
      b.style.opacity = u.toFixed(2);
      b.setAttribute("transform", "translate(0 " + (3 * (1 - u)).toFixed(2) + ")");
    });
    let waiting = 0;
    ["A", "B"].forEach((id, i) => {
      const inn = ease(span(T, TL.cardIn[i][0], TL.cardIn[i][1]));
      const out = ease(span(T, TL.cardOut[i][0], TL.cardOut[i][1]));
      const dy = id === "B" ? slot * (1 - ease(span(T, TL.rise[0], TL.rise[1]))) : 0;
      cards[id].setAttribute("transform", "translate(" + (40 * (1 - inn)).toFixed(2) + " " + (dy + 30 * out).toFixed(2) + ")");
      cards[id].style.opacity = (inn * (1 - out)).toFixed(2);
      const r = ease(span(T, TL.cardOut[i][0] + 0.3, 0.6));
      rows[id].style.opacity = r.toFixed(2);
      rows[id].setAttribute("transform", "translate(0 " + (-6 * (1 - r)).toFixed(2) + ")");
      if (T >= TL.cardIn[i][0] + 0.4 && T < TL.clicks[i]) waiting += 1;
      const pressed = T >= TL.clicks[i] && T < TL.clicks[i] + 0.3;
      const done = T >= TL.clicks[i] + 0.3;
      chips[id].setAttribute("class", pressed ? "is-pressed" : done ? "is-done" : "");
    });
    dots.forEach((d, i) => { d.style.opacity = waiting > i ? 1 : 0; });
    const pulse = span(T, TL.pulse[0], TL.pulse[1]);
    ring.style.opacity = (pulse > 0 && pulse < 1 ? Math.sin(pulse * Math.PI) : 0).toFixed(2);
    empty.style.opacity = ease(span(T, TL.cardOut[1][0] + 0.5, 0.6)).toFixed(2);
    let p = D.rest;
    for (const [a, d, to] of TL.moves) {
      if (T >= a) { const u = ease(span(T, a, d)); p = [lerp(p[0], spots[to][0], u), lerp(p[1], spots[to][1], u)]; }
    }
    const press = TL.clicks.some((c) => T >= c && T < c + 0.3) ? 0.9 : 1;
    cursor.setAttribute("transform", "translate(" + p[0].toFixed(2) + " " + p[1].toFixed(2) + ") scale(" + press + ")");
    if (T >= TL.cardOut[1][0]) return "0 waiting \u00b7 2 answered, one click each";
    if (step === 3 && T >= TL.cardOut[0][0]) return "1 waiting \u00b7 1 answered";
    return null;
  };
};

// Fig 3: pegs on a tally board.
RENDER.autonomy = function (svg, D) {
  const P = D.P;
  const pegs = Array.from(svg.querySelectorAll("[data-peg]"));
  const lamps = Array.from(svg.querySelectorAll("[data-lamp]"));
  const locks = Array.from(svg.querySelectorAll("[data-lock]"));
  const loupe = svg.querySelector("[data-loupe]");
  return function (T) {
    D.pegs.forEach((p, n) => {
      const el = pegs[n];
      const u = span(T, p.t, 0.5);
      let z = 5 + D.drop * (1 - u * u), op = clamp((T - p.t) / 0.15);
      if (u >= 1) z = 5 + 1.2 * Math.sin(clamp((T - p.t - 0.5) / 0.25) * Math.PI);
      if (p.r === D.reset.row) {
        const v = ease(span(T, D.reset.at + 0.07 * p.h, 0.7));
        z += 16 * v; op *= 1 - v;
      }
      el.style.opacity = op.toFixed(2);
      moveBy(el, P, [p.x, p.y, z]);
    });
    lamps.forEach((l) => {
      const row = +l.getAttribute("data-lamp");
      let cls = "lamp";
      if (row === D.earn.row && T >= D.earn.at) cls += T >= D.audit[0] && T < D.audit[0] + D.audit[1] ? " c-mark" : " c-ok";
      l.setAttribute("class", cls);
    });
    if (loupe) {
      const [a0, d] = D.audit;
      const inn = ease(span(T, a0 - 0.3, 0.7)), out = ease(span(T, a0 + d, 0.6));
      loupe.style.opacity = (inn * (1 - out)).toFixed(2);
      moveBy(loupe, P, [D.audited[0] + 40 * (1 - inn) + 40 * out, D.audited[1] - 30 * (1 - inn), 22 + 4 * (1 - inn) + 4 * out]);
    }
    locks.forEach((l, i) => {
      const u = span(T, D.locks + 0.25 * i, 0.9);
      moveBy(l, P, [0, 0, 2.2 * Math.sin(u * Math.PI * 2) * (1 - u)]);
    });
    return null;
  };
};

// Fig 4: a cart, bollards, a button and a timer.
RENDER.guard = function (svg, D) {
  const P = D.P, TL = D.TL;
  const q = (s) => svg.querySelector(s);
  const carts = { a: q('[data-cart="a"]'), b: q('[data-cart="b"]') };
  const behind = q('[data-slot="behind"]'), ahead = q('[data-slot="ahead"]');
  const bollards = Array.from(svg.querySelectorAll("[data-bollard]"));
  const hand = q("[data-hand]"), tip = iso([D.BTN[0], D.BTN[1], 20.6], P);
  const light = q("[data-light]"), button = q("[data-button]"), needle = q("[data-needle]"), win = q("[data-window]");
  const [tx, ty] = D.TIMER, tz = D.timerZ;
  const onDial = (a, r) => iso([tx + Math.sin(a) * r, ty - Math.cos(a) * r, tz], P);
  const f = (p) => p[0].toFixed(2) + " " + p[1].toFixed(2);
  return function (T, step) {
    const A = TL.a;
    let xa = A.from + (D.STOP - A.from) * ease(span(T, A.in[0], A.in[1]));
    xa += 1.5 * Math.sin(Math.PI * span(T, A.bump[0], A.bump[1]));
    xa += (A.to - D.STOP) * ease(span(T, A.go[0], A.go[1]));
    const nose = xa + D.CART.x + D.CART.w;
    const home = nose > D.GATE_X - 3.2 ? ahead : behind;
    if (carts.a.parentNode !== home) home.appendChild(carts.a);
    moveBy(carts.a, P, [xa, 0, 0]);
    const B = TL.b;
    const xb = B.from + (D.STOP - B.from) * ease(span(T, B.in[0], B.in[1]));
    carts.b.style.opacity = clamp((T - B.appear) / 0.3).toFixed(2);
    moveBy(carts.b, P, [xb, 0, 0]);
    const down = ease(span(T, TL.down[0], TL.down[1])) * (1 - ease(span(T, TL.up[0], TL.up[1])));
    bollards.forEach((b) => moveBy(b, P, [0, 0, -(D.BOLLARD_H + 2.4) * down]));
    const open = T >= TL.yes && T < TL.used;
    light.setAttribute("class", open ? "c-ok" : "c-no");
    const push = Math.sin(Math.PI * span(T, TL.press[0], TL.press[1]));
    moveBy(button, P, [0, 0, -2.4 * push]);
    const come = ease(span(T, TL.press[0] - 1.4, 1.2)), go = ease(span(T, TL.press[0] + 0.7, 1.0));
    hand.style.opacity = (come * (1 - go)).toFixed(2);
    const hx = tip[0] - 2 + 34 * (1 - come) + 34 * go, hy = tip[1] - 2 + 26 * (1 - come) + 26 * go + 2 * push;
    hand.setAttribute("transform", "translate(" + hx.toFixed(2) + " " + hy.toFixed(2) + ") scale(" + (1.5 - 0.12 * push).toFixed(2) + ")");
    const left = T < TL.yes || T >= TL.used ? 0 : D.PERMIT - (T - TL.yes) * D.MIN_PER_S;
    const shown = left * ease(span(T, TL.yes, 0.5)) * (1 - ease(span(T, TL.used, 0.6))) + (T >= TL.used ? (D.PERMIT - (TL.used - TL.yes) * D.MIN_PER_S) * (1 - ease(span(T, TL.used, 0.6))) : 0);
    const a = (Math.max(0, shown) / 60) * Math.PI * 2;
    needle.setAttribute("d", "M" + f(onDial(a + Math.PI, 2.4)) + "L" + f(onDial(a, 8.6)));
    if (a > 0.01) {
      let d = "M" + f(iso([tx, ty, tz], P));
      const n = Math.max(2, Math.ceil(a / 0.15));
      for (let i = 0; i <= n; i++) d += "L" + f(onDial((a * i) / n, 9));
      win.setAttribute("d", d + "Z");
    } else win.setAttribute("d", "");
    if (step === 3) return "open · " + Math.max(0, Math.round(left)) + " min left · 1 release";
    return null;
  };
};

// The engine: one clock per demo, played, paused, stepped or seeked.
function mountDemo(root, id, opts) {
  const def = DEFS[id];
  const stage = root.querySelector(".demo-stage");
  stage.innerHTML = def.svg;
  const svg = stage.querySelector("svg");
  const render = RENDER[id](svg, def.data);
  const readout = root.querySelector("[data-readout]");
  const stepEl = root.querySelector("[data-step]");
  const bar = root.querySelector("[data-bar]");
  const playBtn = root.querySelector('[data-act="play"]');
  const marks = def.marks, duration = def.duration;
  const still = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const ends = marks.map((m, i) => (i + 1 < marks.length ? marks[i + 1].at : duration));
  let T = 0, stopAt = duration, playing = false, frame = 0, last = 0, visible = false, started = false;
  const stepAt = (t) => { let s = 0; marks.forEach((m, i) => { if (t >= m.at - 1e-6) s = i; }); return s; };
  let lastText = "";
  function draw() {
    const step = stepAt(Math.min(T, duration - 1e-6));
    const text = render(T, step, marks) || marks[step].say;
    if (readout && text !== lastText) { readout.textContent = text; lastText = text; }
    if (stepEl) stepEl.textContent = (step + 1) + " / " + marks.length;
    if (bar) bar.style.setProperty("--at", (T / duration).toFixed(4));
    if (playBtn) playBtn.textContent = playing ? "Pause" : T >= duration - 1e-6 ? "Replay" : "Play";
    root.setAttribute("data-state", playing ? "playing" : T >= duration - 1e-6 ? "done" : "paused");
  }
  function tick(now) {
    const dt = last ? Math.min((now - last) / 1000, 1 / 20) : 0;
    last = now;
    T = Math.min(stopAt, T + dt);
    if (T >= stopAt) playing = false;
    draw();
    frame = playing && visible ? requestAnimationFrame(tick) : 0;
  }
  function run() { if (!frame && playing && visible) { last = 0; frame = requestAnimationFrame(tick); } }
  function playTo(t) {
    stopAt = Math.min(duration, t);
    if (still) { T = stopAt; playing = false; draw(); return; }
    playing = T < stopAt; draw(); run();
  }
  const api = {
    id, duration, marks: marks.map((m) => ({ at: m.at, say: m.say })),
    seek(t) { playing = false; if (frame) cancelAnimationFrame(frame); frame = 0; T = clamp(t, 0, duration); draw(); return T; },
    play() { if (T >= duration - 1e-6) T = 0; playTo(duration); },
    pause() { playing = false; draw(); },
    replay() { T = 0; playTo(duration); },
    next() {
      let s = stepAt(T);
      // A second press while a step is still playing finishes it at once and plays the next one.
      if (playing && stopAt < duration && stopAt <= ends[s] + 1e-6) { T = ends[s]; s = stepAt(T); playTo(ends[s]); return; }
      if (T < ends[s] - 1e-3) playTo(ends[s]); else if (s + 1 < marks.length) playTo(ends[s + 1]);
    },
    back() { const s = stepAt(T); const target = T > marks[s].at + 0.05 && s > 0 ? ends[s - 1] : s > 1 ? ends[s - 2] : 0; playing = false; T = target; draw(); },
  };
  root.querySelectorAll("[data-act]").forEach((b) => {
    b.addEventListener("click", () => {
      started = true;
      if (readout) readout.setAttribute("aria-live", "polite");
      const act = b.getAttribute("data-act");
      if (act === "play") { if (playing) api.pause(); else api.play(); }
      else api[act]();
    });
  });
  if (opts.autoplay) {
    if (window.IntersectionObserver) {
      new IntersectionObserver((entries) => {
        visible = entries[entries.length - 1].isIntersecting;
        if (visible && !started) { started = true; if (still) { T = duration; draw(); } else api.replay(); }
        else run();
      }, { rootMargin: "0px 0px -15% 0px" }).observe(stage);
    } else { visible = true; started = true; T = duration; draw(); }
  } else { visible = true; }
  T = opts.autoplay && !still ? 0 : duration;
  draw();
  window.agencyDemos = window.agencyDemos || {};
  window.agencyDemos[id] = api;
  return api;
}

window.agencyDemoDefs = Object.fromEntries(Object.entries(DEFS).map(([id, d]) => [id, { fig: d.fig, title: d.title, hint: d.hint, label: d.label, duration: d.duration }]));
window.mountAgencyDemo = mountDemo;
document.querySelectorAll("[data-demo]").forEach((root) => mountDemo(root, root.getAttribute("data-demo"), { autoplay: !root.hasAttribute("data-film") }));

// Tabs on the page: one demo at a time, chosen by the reader; arrows move between tabs.
(function () {
  const list = document.querySelector(".demo-tabs");
  if (!list) return;
  const tabs = Array.from(list.querySelectorAll('[role="tab"]'));
  function select(tab, focus) {
    tabs.forEach((t) => {
      const on = t === tab;
      t.setAttribute("aria-selected", on ? "true" : "false");
      t.tabIndex = on ? 0 : -1;
      document.getElementById(t.getAttribute("aria-controls")).hidden = !on;
    });
    if (focus) tab.focus();
  }
  tabs.forEach((t, i) => {
    t.addEventListener("click", () => select(t, false));
    t.addEventListener("keydown", (e) => {
      const k = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
      if (e.key === "Home") { e.preventDefault(); select(tabs[0], true); return; }
      if (e.key === "End") { e.preventDefault(); select(tabs[tabs.length - 1], true); return; }
      if (!k) return;
      e.preventDefault();
      select(tabs[(i + k + tabs.length) % tabs.length], true);
    });
  });
})();
