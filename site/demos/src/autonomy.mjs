// Fig 3. Autonomy earned per domain, as a peg tally board: one row per domain, five holes. Each answer you give drops a
// peg: green when the prediction was right, violet when it was right and asked blind, red when wrong, which empties the
// row. Five in a row with two blind lights the row's lamp: that domain decides alone. Reserved rows are strapped shut.
import { k, tools, basePlate, figure } from "./common.mjs";

const W = 600, H = 380;
// Agency's own rule (agency.py): STREAK = 5, BLIND_NEEDED = 2, AUDIT_EVERY = 5; reserved domains never earn.
const STREAK = 5, BLIND_NEEDED = 2;
const ROWS = [
  { name: "copy", y: -48 },
  { name: "design", y: -24 },
  { name: "money", y: 0, reserved: true },
  { name: "legal", y: 24, reserved: true },
  { name: "releases", y: 48, reserved: true },
];
const BASE = { x: -170, y: -62, w: 330, d: 152, r: 6 };
const KEY = { x: -128, y: 70, w: 200, d: 15, r: 1.4 };
const HOLE_X = (i) => -62 + 22 * i;
const LAMP_X = 112;
const RAIL = { x0: -80, x1: 96 };
const PEG_DROP = 34;

// The answers, in order: [row, hole, kind, time]. kind: ok (right), blind (right, asked without the prediction), no.
const ANSWERS = [
  [0, 0, "ok", 0.6], [0, 1, "blind", 2.7],
  [0, 2, "ok", 5.0], [0, 3, "blind", 5.8], [0, 4, "ok", 6.6],
  [1, 0, "ok", 10.6], [1, 1, "blind", 11.2], [1, 2, "ok", 11.8], [1, 3, "no", 12.8],
];
const RESET = { row: 1, at: 13.7 };
const EARN = { row: 0, at: 8.2 };
const AUDIT = [15.4, 1.6];
const LOCKS = 17.6;
const marks = [
  { at: 0, say: "Your answer scores the agent's prediction: right" },
  { at: 2.3, say: "Asked blind, prediction hidden: still right" },
  { at: 4.7, say: "copy: five right in a row" },
  { at: 7.9, say: "Two of them blind: copy now decides alone" },
  { at: 10.3, say: "One wrong answer and design starts over" },
  { at: 15.1, say: "About 1 in 5 of copy's calls is still audited" },
  { at: 17.4, say: "Money, legal and releases never unlock" },
];
const duration = 20.6;

// The rule, checked here on the answers above, so the figure cannot show a row lit that the rule would not light.
(function check() {
  const row = ANSWERS.filter((a) => a[0] === EARN.row);
  const blind = row.filter((a) => a[2] === "blind").length;
  if (row.length !== STREAK || blind < BLIND_NEEDED || row.some((a) => a[2] === "no")) throw new Error("copy would not earn");
})();

const P = k.fitProjection([...k.boxCorners(BASE, -14, 0), [-150, -62, 40], [140, 62, 30], [64, -48, 34]], W, H, { pad: 20, azimuth: 58, elevation: 38 });
const { at, S, L, D, slab, cyl, screw } = tools(P);

function row(r, i) {
  const out = [];
  const y = r.y;
  const plate = { x: -152, y: y - 8, w: 56, d: 16, r: 1.2 };
  out.push(slab(plate, 0, 1.4, { tone: "mid" }, 3, 0.3));
  out.push(L(k.planOutline(k.insetPlan(plate, 1.4), 1.4, P), { tone: "faint" }));
  out.push(D([at([plate.x + 2.6, y, 1.4]), at([plate.x + plate.w - 2.6, y, 1.4])], { size: 0.4 }));
  out.push(k.faceTextSvg(k.topMatrix([plate.x + 6, y + 2.6], 1.4, P, "x"), r.name, { size: 7.2, tone: "hi" }));
  const rail = { x: RAIL.x0, y: y - 9, w: RAIL.x1 - RAIL.x0, d: 18, r: 2 };
  out.push(slab(rail, 0, 5, { tone: "mid" }, 3, 0.8));
  out.push(L(k.lineOnTop([RAIL.x0 + 1, y + 7], [RAIL.x1 - 1, y + 7], 5, P), { tone: "faint" }));
  for (let h = 0; h < STREAK; h++) {
    out.push(`<path class="hole" d="${k.planOutline({ x: HOLE_X(h) - 4, y: y - 4, w: 8, d: 8, r: 4 }, 5, P, 4)}"/>`);
    out.push(L(k.ring(HOLE_X(h), y, 5.4, 5, P, 20), { tone: "lo" }));
  }
  // tick marks under the holes, on the rail's front edge
  out.push(L(k.ring(RAIL.x0 + 6, y, 1.4, 5, P, 10), { tone: "lo" }));
  if (r.reserved) {
    const strap = { x: RAIL.x0 + 2, y: y - 6, w: RAIL.x1 - RAIL.x0 - 4, d: 12, r: 1 };
    out.push(slab(strap, 5, 2.2, { tone: "hi", className: "c-ink" }, 3, 0.4));
    for (const x of [strap.x + 5, strap.x + strap.w - 5, HOLE_X(1) + 11, HOLE_X(3) - 11]) {
      out.push(cyl(x, y, 2.2, 7.2, 1, { tone: "mid" }, 14));
      out.push(L(k.lineOnTop([x - 1.4, y - 1.4], [x + 1.4, y + 1.4], 8.2, P), { tone: "lo" }));
    }
    out.push(`<g data-lock="${i}">${padlock(y)}</g>`);
  } else {
    out.push(`<g data-pegs="${i}"></g>`);
    out.push(lamp(y, i));
  }
  return out.join("");
}

function lamp(y, i) {
  const out = [];
  out.push(cyl(LAMP_X, y, 8, 0, 3, { tone: "mid" }, 22));
  out.push(cyl(LAMP_X, y, 6.2, 3, 6, { tone: "mid" }, 22));
  out.push(L(k.sideArc(LAMP_X, y, 6.2, 6, P, 14), { tone: "faint" }));
  out.push(`<g class="lamp" data-lamp="${i}">${cyl(LAMP_X, y, 5, 9, 4.4, { tone: "hi" }, 22)}${L(k.ring(LAMP_X, y, 2.6, 13.4, P, 14), { tone: "lo" })}</g>`);
  return out.join("");
}

function padlock(y) {
  const out = [];
  const body = { x: LAMP_X - 7, y: y - 4.5, w: 14, d: 9, r: 1.4 };
  out.push(slab({ x: LAMP_X - 9, y: y - 7, w: 18, d: 14, r: 2 }, 0, 3, { tone: "mid" }, 3, 0.5));
  // the shackle, in the plane of the lock's long side
  const m = k.sideMatrix([LAMP_X - 4.2, y], 14, P, "left");
  out.push(`<g transform="${m}"><path class="shackle" d="M0 0V-5A4.2 4.2 0 0 1 8.4 -5V0"/></g>`);
  out.push(slab(body, 3, 11, { tone: "hi", className: "c-mark" }, 3, 0.6));
  out.push(cyl(LAMP_X, y + 4.5, 1.3, 7, 0.01, { tone: "hi" }, 10));
  out.push(D([at([LAMP_X, y + 4.6, 8.4])], { size: 0.7, tone: "hi" }));
  return out.join("");
}

function peg(kind) {
  const cls = kind === "ok" ? "c-ok" : kind === "blind" ? "c-blind" : "c-no";
  return cyl(0, 0, 3.4, 0, 9, { tone: "hi", className: cls }, 18) + cyl(0, 0, 4.4, 9, 2.4, { tone: "hi", className: cls }, 18, 0.4);
}

// The key, engraved on a strip in front of the rows: what each peg colour means.
function key() {
  const out = [];
  out.push(slab(KEY, 0, 1.2, { tone: "mid" }, 3, 0.3));
  out.push(L(k.planOutline(k.insetPlan(KEY, 1.4), 1.2, P), { tone: "faint" }));
  [["ok", "right"], ["blind", "right, blind"], ["no", "wrong"]].forEach(([kind, word], i) => {
    const x = KEY.x + 10 + i * 64, y = KEY.y + KEY.d / 2;
    out.push(`<g transform="translate(${at([x, y, 1.2]).map((v) => v.toFixed(2)).join(" ")}) scale(.62) translate(${(-at([0, 0, 0])[0]).toFixed(2)} ${(-at([0, 0, 0])[1]).toFixed(2)})">${peg(kind)}</g>`);
    out.push(k.faceTextSvg(k.topMatrix([x + 6, y + 2.4], 1.2, P, "x"), word, { size: 6.4, tone: "hi" }));
  });
  return out.join("");
}

// The audit: a loupe that passes over one of copy's pegs.
function loupe() {
  const y = ROWS[0].y;
  return `<g data-loupe style="opacity:0">` +
    slab({ x: 6, y: -1.6, w: 20, d: 3.2, r: 1.2 }, 0, 2.4, { tone: "hi", className: "c-ink" }, 3, 0.4) +
    cyl(0, 0, 9, 0, 2.4, { tone: "hi", className: "c-ink" }, 28) +
    `<g class="lens">${cyl(0, 0, 7.4, 2.4, 0.2, { tone: "hi", className: "c-blue" }, 28)}</g>` +
    `</g>`;
}

function build() {
  const body = [basePlate(P, BASE, { ruler: false }), key()];
  ROWS.forEach((r, i) => body.push(row(r, i)));
  body.push(loupe());
  // pegs live in their row's group, each built at the origin and moved to its hole
  const pegs = ANSWERS.map(([r, h, kind], n) => ({ n, r, h, kind }));
  const svg = figure({
    width: W, height: H,
    label: "A tally board with one row per kind of decision: copy, design, money, legal and releases. A key in front of the rows reads right, right blind, wrong. Each row has five holes and a lamp. Each answer you give drops a peg in the next hole: green when the agent predicted your answer, violet when it was right and the question was asked without showing the prediction, red when it was wrong. Copy fills five holes with two violet and its lamp lights. Design takes a red peg and its row empties. A loupe passes over one of copy's pegs: an audit. Money, legal and releases are strapped shut with a padlock and never light.",
    body,
  });
  // put the pegs inside their rows' groups, in hole order (back to front along x is the same as hole order)
  let out = svg;
  for (let i = 0; i < ROWS.length; i++) {
    const mine = pegs.filter((p) => p.r === i);
    out = out.replace(`<g data-pegs="${i}"></g>`, `<g data-pegs="${i}">${mine.map((p) => `<g data-peg="${p.n}" style="opacity:0">${peg(p.kind)}</g>`).join("")}</g>`);
  }
  return {
    id: "autonomy",
    fig: "Fig 3",
    tab: "Earned Autonomy",
    title: "Autonomy Is Earned",
    hint: "Five right in a row, two of them blind",
    readout: marks[marks.length - 1].say,
    label: "A tally board: one row per kind of decision, five holes and a lamp per row. Right answers fill a row and light its lamp; a wrong one empties it; a loupe audits one; money, legal and releases are padlocked.",
    alt: "Each answer you give scores the agent's prediction, one peg per answer, one row per kind of decision. Green: the agent predicted your answer. Violet: right, and the question was asked without showing the prediction. Red: wrong, and the row starts over. Five right in a row, two of them blind, and that kind of decision is made alone, with about one in five still audited at random. Pricing, money, legal, releases and anything irreversible never unlock.",
    width: W, height: H, svg: out,
    data: { P, audited: [HOLE_X(2), ROWS[0].y], pegs: ANSWERS.map(([r, h, kind, t]) => ({ r, h, kind, t, x: HOLE_X(h), y: ROWS[r].y })), drop: PEG_DROP, reset: RESET, earn: EARN, audit: AUDIT, locks: LOCKS },
    marks, duration,
  };
}

export default build();
