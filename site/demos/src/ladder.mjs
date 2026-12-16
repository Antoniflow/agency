// Fig 1. The knowledge ladder as a ball cascade: four trays step down; each rung opens its gate for the questions it
// can answer, and only what is left rolls on to the last tray, yours.
import { k, tools, basePlate, ballSvg, figure } from "./common.mjs";

const W = 600, H = 380;
const R = 5;
const TRAYS = [
  { x0: -150, x1: -80, z: 90 },
  { x0: -80, x1: -10, z: 64 },
  { x0: -10, x1: 60, z: 38 },
  { x0: 60, x1: 150, z: 12 },
];
const GX = TRAYS.slice(0, 3).map((t) => (t.x0 + t.x1) / 2);
const SPOUT_Y = 22;
const CATCH = GX.map((gx) => ({ x: gx - 32, y: 28, w: 64, d: 22, r: 1.5 }));
const CATCH_Z = 1.5;
const BASE = { x: -182, y: -36, w: 352, d: 108, r: 6 };
const HOP = [-142, 0];
const NAMES = ["RULES", "TEAM", "CHIEF", "YOU"];
const V = 72; // roll speed, units per second
const G = 520; // gravity, units per second squared

// The run: four single questions, one per rung, then eight more in a row.
const FIRST = [0, 1, 2, 3];
const BATCH = [0, 0, 1, 0, 2, 0, 1, 0];

const P = k.fitProjection(
  [...k.boxCorners(BASE, -14, 0), [HOP[0], HOP[1], 126], [-164, -20, 122], [150, 0, 20]],
  W, H, { pad: 26, azimuth: 55 },
);
const { at, S, L, D, slab, cyl, screw } = tools(P);

// Plan every ball's path as segments: roll (eased at the first start) or fall (gravity on z).
function plan() {
  const balls = [];
  const gates = [[], [], []];
  const landed = [0, 0, 0, 0];
  let t = 0.4;
  const marks = [];
  const journey = (stop, t0, ease) => {
    const seg = [];
    let x = HOP[0], now = t0;
    const push = (kind, t1, from, to, slot) => { seg.push({ kind, t0: now, t1, from, to, slot }); now = t1; };
    seg.push({ kind: "appear", t0: now, t1: now + 0.35, from: [x, 0, TRAYS[0].z + R], to: [x, 0, TRAYS[0].z + R], slot: "t0" });
    now += 0.35;
    for (let j = 0; j <= Math.min(stop, 3); j++) {
      const tr = TRAYS[j];
      const z = tr.z + R;
      if (j === stop && stop < 3) {
        const gx = GX[j];
        const d = gx - x;
        push(j === 0 && ease ? "rolle" : "roll", now + Math.abs(d) / V * (j === 0 ? 1.25 : 1), [x, 0, z], [gx, 0, z], "t" + j);
        gates[j].push([now - 0.55, now + 0.75]);
        push("roll", now + 9 / 55, [gx, 0, z], [gx, 9, z], "t" + j);
        push("roll", now + (SPOUT_Y - 9) / 55, [gx, 9, z], [gx, SPOUT_Y, z], "s" + j);
        const i = landed[j]++;
        const to = [gx - 25 + 10 * i, CATCH[j].y + CATCH[j].d / 2, CATCH_Z + R];
        push("fall", now + Math.sqrt((2 * (z - to[2])) / G), [gx, SPOUT_Y, z], to, "c" + j);
        return { seg, end: now };
      }
      if (j === 3) {
        const i = landed[3]++;
        const rest = tr.x1 - 4 - R - 10 * i;
        push("rolld", now + (rest - x) / V * 1.4, [x, 0, z], [rest, 0, z], "t3");
        return { seg, end: now };
      }
      push(j === 0 && ease ? "rolle" : "roll", now + (tr.x1 - x) / V * (j === 0 ? 1.15 : 1), [x, 0, z], [tr.x1, 0, z], "t" + j);
      const next = TRAYS[j + 1];
      const tf = Math.sqrt((2 * (tr.z - next.z)) / G);
      const land = tr.x1 + V * tf * 0.6;
      push("fall", now + tf, [tr.x1, 0, z], [land, 0, next.z + R], "t" + (j + 1));
      x = land;
    }
    return { seg, end: now };
  };
  const SAY = ["Your written rules answer it", "The team that knows answers it", "The chief of staff answers it", "Only this one reaches you"];
  FIRST.forEach((stop, i) => {
    marks.push({ at: t - 0.4, say: SAY[i] });
    const j = journey(stop, t, true);
    balls.push({ stop, seg: j.seg });
    t = j.end + 1.3;
  });
  marks.push({ at: t - 0.4, say: "Most never reach you" });
  let end = t;
  BATCH.forEach((stop, i) => {
    const j = journey(stop, t + i * 0.9, false);
    balls.push({ stop, seg: j.seg });
    end = Math.max(end, j.end);
  });
  return { balls, gates, marks, duration: end + 1.2 };
}

function tray(i) {
  const tr = TRAYS[i];
  const you = i === 3;
  const back = [];
  const front = [];
  // posts from the base to the tray
  for (const x of [tr.x0 + 10, tr.x1 - 10]) {
    back.push(cyl(x, 0, 4.2, 0, 2, { tone: "lo" }));
    back.push(cyl(x, 0, 2.6, 2, tr.z - 7, { tone: "mid", crease: "none" }));
    back.push(L(k.sideArc(x, 0, 2.6, tr.z * 0.45, P, 12), { tone: "faint" }));
    back.push(cyl(x, 0, 3.6, tr.z - 9, 4, { tone: "mid" }));
  }
  const body = { x: tr.x0, y: -11, w: tr.x1 - tr.x0, d: 22, r: 1 };
  back.push(slab(body, tr.z - 5, 5, { tone: you ? "hi" : "mid", className: you ? "c-mark" : "" }, 4, 0.6));
  back.push(L(k.lineOnTop([tr.x0 + 1, -6], [tr.x1 - 1, -6], tr.z, P), { tone: "faint" }));
  back.push(L(k.lineOnTop([tr.x0 + 1, 6], [tr.x1 - 1, 6], tr.z, P), { tone: "faint" }));
  back.push(slab({ x: tr.x0, y: -11, w: tr.x1 - tr.x0, d: 2, r: 0.5 }, tr.z, 3, { tone: "mid" }, 3, 0.3));
  back.push(D([tr.x0 + 4, tr.x1 - 4].map((x) => at([x, -10, tr.z + 3])), { size: 0.4 }));
  if (you) back.push(slab({ x: tr.x1 - 5, y: -11, w: 5, d: 22, r: 0.8 }, tr.z, 8, { tone: "mid" }, 3, 0.4), D([at([tr.x1 - 2.5, -6, tr.z + 8]), at([tr.x1 - 2.5, 6, tr.z + 8])], { size: 0.45 }));
  if (!you) {
    const gx = GX[i];
    front.push(slab({ x: tr.x0, y: 9, w: gx - 7 - tr.x0, d: 2, r: 0.5 }, tr.z, 3, { tone: "mid" }, 3, 0.3));
    front.push(slab({ x: gx + 7, y: 9, w: tr.x1 - gx - 7, d: 2, r: 0.5 }, tr.z, 3, { tone: "mid" }, 3, 0.3));
    front.push(D([tr.x0 + 4, tr.x1 - 4].map((x) => at([x, 10, tr.z + 3])), { size: 0.4 }));
  } else {
    front.push(slab({ x: tr.x0, y: 9, w: tr.x1 - tr.x0, d: 2, r: 0.5 }, tr.z, 3, { tone: "mid" }, 3, 0.3));
    front.push(k.faceTextSvg(k.sideMatrix([tr.x1 - 34, 11], tr.z - 1.2, P, "left"), NAMES[3], { size: 5.6, tone: "hi" }));
  }
  return { back: back.join(""), front: front.join("") };
}

function gate(i) {
  const tr = TRAYS[i];
  const gx = GX[i];
  const out = [];
  for (const x of [gx - 8.6, gx + 8.6]) out.push(cyl(x, 10, 1.2, tr.z + 3, 15, { tone: "mid", crease: "none" }, 14));
  out.push(slab({ x: gx - 10, y: 8.6, w: 20, d: 2.8, r: 0.6 }, tr.z + 18, 2.4, { tone: "mid" }, 3, 0.3));
  out.push(D([at([gx - 8.6, 10, tr.z + 20.4]), at([gx + 8.6, 10, tr.z + 20.4])], { size: 0.45 }));
  const flap = slab({ x: gx - 6.6, y: 9.2, w: 13.2, d: 1.6, r: 0.4 }, tr.z, 3.2, { tone: "hi", lit: true }, 3, 0.3);
  return { guides: out.join(""), flap: `<g data-gate="${i}">${flap}</g>` };
}

function spout(i) {
  const tr = TRAYS[i];
  const gx = GX[i];
  const out = [];
  out.push(slab({ x: gx - 7, y: 11, w: 14, d: SPOUT_Y - 11, r: 0.6 }, tr.z - 2, 2, { tone: "mid" }, 3, 0.3));
  out.push(slab({ x: gx - 7, y: 11, w: 1.5, d: SPOUT_Y - 11, r: 0.4 }, tr.z, 2.4, { tone: "mid" }, 3, 0.2));
  out.push(cyl(gx, 13, 1.6, tr.z - 9, 7, { tone: "mid", crease: "none" }, 12));
  return out.join("");
}
function spoutFront(i) {
  const tr = TRAYS[i];
  const gx = GX[i];
  return slab({ x: gx + 5.5, y: 11, w: 1.5, d: SPOUT_Y - 11, r: 0.4 }, tr.z, 2.4, { tone: "mid" }, 3, 0.2);
}

function catchTray(i) {
  const c = CATCH[i];
  const back = [];
  back.push(`<path class="iso-halo" d="${k.haloOf(c, 0, 1, P)}"/>`);
  back.push(slab(c, 0, CATCH_Z, { tone: "lo" }, 4, 0.3));
  back.push(L(k.planOutline(k.insetPlan(c, 3), CATCH_Z, P), { tone: "faint" }));
  back.push(slab({ x: c.x, y: c.y, w: c.w, d: 1.6, r: 0.4 }, CATCH_Z, 3, { tone: "mid" }, 3, 0.2));
  back.push(slab({ x: c.x, y: c.y, w: 1.6, d: c.d, r: 0.4 }, CATCH_Z, 3, { tone: "mid" }, 3, 0.2));
  const front = [];
  front.push(slab({ x: c.x + c.w - 1.6, y: c.y, w: 1.6, d: c.d, r: 0.4 }, CATCH_Z, 3, { tone: "mid" }, 3, 0.2));
  front.push(slab({ x: c.x, y: c.y + c.d - 1.6, w: c.w, d: 1.6, r: 0.4 }, CATCH_Z, 3, { tone: "mid" }, 3, 0.2));
  const tag = { x: c.x + c.w / 2 - 22, y: c.y + c.d + 2.5, w: 44, d: 11, r: 0.8 };
  front.push(slab(tag, 0, 0.8, { tone: "lo" }, 3, 0));
  front.push(k.faceTextSvg(k.topMatrix([tag.x + 22, tag.y + 7.9], 0.8, P, "x"), NAMES[i], { size: 7.2, tone: "hi", anchor: "middle" }));
  front.push(D([at([tag.x + 1.6, tag.y + 3.5, 0.8]), at([tag.x + tag.w - 1.6, tag.y + 3.5, 0.8])], { size: 0.35 }));
  return { back: back.join(""), front: front.join("") };
}

function hopper() {
  const out = [];
  const post = [-164, -20];
  out.push(cyl(post[0], post[1], 4.6, 0, 2, { tone: "lo" }));
  out.push(cyl(post[0], post[1], 2.8, 2, 116, { tone: "mid", crease: "none" }));
  out.push(L([40, 80].map((z) => k.sideArc(post[0], post[1], 2.8, z, P, 12)).join(""), { tone: "faint" }));
  const clamp = { x: post[0] - 5, y: post[1] - 5, w: 10, d: 10, r: 1.6 };
  out.push(slab(clamp, 110, 8, { tone: "mid" }, 3, 0.5));
  out.push(slab({ x: post[0] + 5, y: -14, w: HOP[0] - 10 - post[0] - 5 + 1, d: 6, r: 1 }, 114, 4, { tone: "mid" }, 3, 0.4));
  out.push(cyl(HOP[0], HOP[1], 4.2, 101, 7, { tone: "mid" }));
  const box = { x: HOP[0] - 10, y: -11, w: 20, d: 22, r: 1.6 };
  out.push(slab(box, 108, 16, { tone: "hi", className: "c-blue" }, 4, 0.8));
  out.push(L(k.planOutline(k.insetPlan(box, 2.4), 124, P), { tone: "lo" }));
  out.push(L(k.ringSeam ? k.sideSeam(box, 112, P, 4) : "", { tone: "faint" }));
  out.push(D(k.corners(box, 4).map(([x, y]) => at([x, y, 124])), { size: 0.45 }));
  return out.join("");
}

function build() {
  const { balls, gates, marks, duration } = plan();
  const body = [basePlate(P, BASE, { ruler: false })];
  body.push(hopper());
  const ballFor = (i) => ballSvg(P, R, i === 3 || balls[i].stop === 3 ? "c-blue" : "c-blue", ` data-ball="${i}" style="opacity:0"`);
  for (let i = 0; i < 4; i++) {
    const t = tray(i);
    body.push(t.back);
    body.push(`<g data-slot="t${i}"></g>`);
    body.push(t.front);
    if (i < 3) {
      const g = gate(i);
      body.push(g.flap, g.guides, spout(i), `<g data-slot="s${i}"></g>`, spoutFront(i));
    }
  }
  for (let i = 0; i < 3; i++) {
    const c = catchTray(i);
    body.push(c.back, `<g data-slot="c${i}"></g>`, c.front);
  }
  body.push(`<g data-pool hidden>${balls.map((_, i) => ballFor(i)).join("")}</g>`);
  const label = "A ball cascade on a bench. Four trays step down from a hopper. Each ball is a question an agent would ask you. The first three trays each have a gate: a tray that knows the answer opens its gate and the ball rolls off into its catch tray. Only the questions no rung can answer roll on to the last tray, which is yours.";
  return {
    id: "ladder",
    fig: "Fig 1",
    tab: "Answer First",
    title: "The Knowledge Ladder",
    alt: "Each ball is a question an agent would ask you. It rolls down four trays: your written rules, the team that knows, the chief of staff, and you. The first tray that knows the answer opens its gate and catches it. In this run of 12 questions, 6 stop at your rules, 3 at the team, 2 at the chief of staff, and 1 reaches you.",
    hint: "Each rung catches what it already knows",
    readout: marks[marks.length - 1].say,
    label,
    width: W, height: H,
    svg: figure({ width: W, height: H, label, body }),
    data: { P, balls, gates, total: balls.length, trayZ: TRAYS.map((t) => t.z) },
    marks, duration,
  };
}

export default build();
