// Fig 2. One queue beside your chat: a monitor shows an editor and an agent chat; the pane on the right collects
// the questions that reach you, each with the answer the agent predicts. One click on the prediction answers it.
import { k, tools, figure } from "./common.mjs";

const W = 600, H = 380;
const MON = { x: -122, y: -22, w: 244, d: 11, r: 2 };
const FACE_Y = MON.y + MON.d;
const Z0 = 52, Z1 = 202;
const SCR = { x: MON.x + 8, z: Z1 - 8, w: MON.w - 16, h: Z1 - Z0 - 20 }; // screen, in the face plane: u right, v down
const PLINTH = { x: -70, y: -50, w: 140, d: 56, r: 4 };
const PANE = { u: 116, w: SCR.w - 116 - 3, v: 12 };
const CARD_H = 34;
const CX = PANE.u + 3, CW = PANE.w - 3, CY = PANE.v + 8;
const CHIP = { x: CX + 3, y: CY + 17, w: CW - 24, h: 9 };

const P = k.fitProjection([...k.boxCorners(PLINTH, -4, 0), ...k.boxCorners(MON, Z0, Z1 + 2)], W, H, { pad: 18, azimuth: 62 });
const { at, S, L, D, slab, cyl, screw } = tools(P);

// The timeline (seconds). Every position below is read from these.
const TL = {
  bubbles: [0.5, 1.5, 2.5, 11.9, 15.4],
  codeFrom: 0.2, codeTo: 3.2,
  cardIn: [[3.9, 0.8], [7.0, 0.8]],
  pulse: [6.0, 1.0],
  moves: [[9.3, 1.2, "A"], [11.3, 1.0, "away"], [13.2, 0.9, "B"], [14.9, 1.0, "home"]],
  clicks: [10.7, 14.3],
  cardOut: [[11.0, 0.7], [14.6, 0.7]],
  rise: [11.4, 0.7],
};
const marks = [
  { at: 0, say: "Your agents work in your chat, as usual" },
  { at: 3.6, say: "A question for you lands in the pane beside it" },
  { at: 5.8, say: "It comes with the answer the agent predicts" },
  { at: 9.0, say: "One click: the prediction becomes your answer" },
  { at: 13.0, say: "One queue for every agent, one click each" },
];
const duration = 17.2;

function plinth() {
  const out = [`<path class="iso-halo" d="${k.haloOf(PLINTH, -4, 1, P)}"/>`];
  out.push(slab(PLINTH, -4, 4, { tone: "mid" }, 5, 1));
  out.push(L(k.planOutline(k.insetPlan(PLINTH, 4), 0, P), { tone: "faint" }));
  return out.join("");
}

function stand() {
  const out = [];
  const foot = { x: -46, y: -40, w: 92, d: 40, r: 6 };
  out.push(`<path class="iso-halo" d="${k.haloOf(foot, 0, 1, P)}"/>`);
  out.push(slab(foot, 0, 4, { tone: "mid" }, 5, 0.8));
  out.push(L(k.planOutline(k.insetPlan(foot, 3), 4, P), { tone: "faint" }));
  out.push(D(k.corners(foot, 6).map(([x, y]) => at([x, y, 4])), { size: 0.45 }));
  const neck = { x: -11, y: -32, w: 22, d: 7, r: 2 };
  out.push(slab(neck, 4, Z0 + 30, { tone: "mid" }, 3, 0.6));
  out.push(slab({ x: -16, y: -26, w: 32, d: 4, r: 1 }, Z0 + 18, 22, { tone: "mid" }, 3, 0.4));
  out.push(D([at([-12, -22, Z0 + 36]), at([12, -22, Z0 + 36])], { size: 0.45 }));
  return out.join("");
}

function monitor() {
  const out = [];
  out.push(slab(MON, Z0, Z1 - Z0, { tone: "mid" }, 3, 1));
  out.push(L(k.sideSeam(MON, Z0 + 10, P, 3), { tone: "faint" }));
  const m = k.sideMatrix([SCR.x, FACE_Y], SCR.z, P, "left");
  out.push(`<g transform="${m}">`);
  out.push(`<rect class="scr-recess" x="-1" y="-1" width="${SCR.w + 2}" height="${SCR.h + 2}"/>`);
  out.push(`<rect class="scr-bg" x="0" y="0" width="${SCR.w}" height="${SCR.h}"/>`);
  out.push(`<clipPath id="q-scr"><rect x="0" y="0" width="${SCR.w}" height="${SCR.h}"/></clipPath><g clip-path="url(#q-scr)">${screen()}</g>`);
  out.push(`</g>`);
  out.push(D([at([MON.x + MON.w - 14, FACE_Y, Z0 + 5])], { size: 0.8, tone: "hi" }));
  out.push(L(k.lineOnTop([MON.x + 4, MON.y + 4], [MON.x + MON.w - 4, MON.y + 4], Z1, P), { tone: "faint" }));
  return out.join("");
}

const tick = (x, y, s) => `<path class="s-tick" d="M${x - 2.6 * s} ${y + 0.2 * s}l${1.9 * s} ${1.9 * s} ${3.4 * s} ${-3.8 * s}"/>`;
const ask = (x, y) => `<rect class="s-ink" x="${x}" y="${y}" width="9" height="9"/><path class="s-q" d="M${x + 2.9} ${y + 3.2}a1.6 1.6 0 1 1 2.2 1.5c-0.5 0.2-0.6 0.6-0.6 1.1"/><rect class="s-paper" x="${x + 3.9}" y="${y + 6.6}" width="1.2" height="1.2"/>`;

// Screen content, in screen units (1 unit = 1 world unit), origin at the top left of the screen.
function screen() {
  const o = [];
  const bar = (x, y, w, h, cls) => `<rect class="${cls}" x="${x}" y="${y}" width="${w}" height="${h}"/>`;
  o.push(bar(0, 0, SCR.w, 8, "s-ink"));
  [4, 9, 14].forEach((x) => o.push(bar(x, 2.5, 3, 3, "s-chrome")));
  // file tree
  o.push(bar(0, 8, 20, SCR.h - 8, "s-side"));
  [14, 21, 28, 35, 42, 49, 56, 70, 77].forEach((y, i) => o.push(bar(3 + (i % 3 === 1 ? 3 : 0), y, [12, 9, 13, 10, 8, 12, 10, 11, 8][i], 2, "s-dim")));
  // editor: code lines that type in
  const code = [[2, 24], [5, 30], [5, 20], [8, 26], [8, 16], [5, 12], [2, 8], [], [2, 26], [5, 22], [5, 32], [8, 18], [5, 14], [2, 8]];
  o.push(`<g data-code>`);
  code.forEach((c, i) => {
    if (!c.length) return;
    const y = 15 + i * 7.5;
    o.push(bar(23, y, 4, 2, "s-dim"));
    o.push(`<rect class="${i % 4 === 1 ? "s-blue" : i % 5 === 3 ? "s-mark-soft" : "s-code"}" x="${29 + c[0]}" y="${y}" width="${c[1]}" height="2" data-w="${c[1]}"/>`);
  });
  o.push(`</g>`);
  o.push(bar(68, 8, 0.6, SCR.h - 8, "s-rule"));
  // chat
  const chat = [[0, 30, 1], [1, 22, 2], [0, 34, 2], [1, 18, 1], [0, 26, 2]];
  o.push(`<g data-chat>`);
  let y = 14;
  chat.forEach(([me, w, lines], i) => {
    const h = 4 + lines * 4;
    const x = me ? 110 - w : 72;
    o.push(`<g data-bubble="${i}" style="opacity:0"><rect class="${me ? "s-me" : "s-bubble"}" x="${x}" y="${y}" width="${w}" height="${h}"/>${Array.from({ length: lines }, (_, j) => bar(x + 3, y + 3 + j * 4, w - 6 - j * 6, 1.6, me ? "s-paper" : "s-dim")).join("")}</g>`);
    y += h + 4;
  });
  o.push(`</g>`);
  o.push(bar(72, SCR.h - 14, 38, 9, "s-input"));
  o.push(bar(75, SCR.h - 10.5, 12, 2, "s-dim"));
  o.push(bar(PANE.u - 2, 8, 0.6, SCR.h - 8, "s-rule"));
  // the Agency pane
  const pu = PANE.u, pw = PANE.w;
  o.push(bar(pu, 8, pw + 3, SCR.h - 8, "s-pane"));
  o.push(bar(pu, 8, pw + 3, 8, "s-ink"));
  o.push(bar(pu + 3, 11, 14, 2, "s-chrome"));
  o.push(`<g data-count>${[0, 1].map((i) => `<rect class="s-mark" data-dot="${i}" x="${pu + pw - 5 - i * 5}" y="10.5" width="3" height="3" style="opacity:0"/>`).join("")}</g>`);
  o.push(`<clipPath id="q-pane"><rect x="${pu}" y="17" width="${pw + 3}" height="${SCR.h - 17}"/></clipPath><g clip-path="url(#q-pane)">`);
  ["A", "B"].forEach((id) => {
    o.push(`<g data-card="${id}" style="opacity:0"><rect class="s-card" x="${CX}" y="${CY}" width="${CW}" height="${CARD_H - 4}"/>` +
      ask(CX + 3, CY + 3) + bar(CX + 15, CY + 4, CW - 26, 2, "s-dim") + bar(CX + 15, CY + 9, CW - 44, 2, "s-dim") +
      `<g data-chip="${id}"><rect class="s-chip" x="${CHIP.x}" y="${CHIP.y}" width="${CHIP.w}" height="${CHIP.h}"/>${bar(CHIP.x + 4, CHIP.y + 3.6, CHIP.w - 22, 1.8, "s-ink")}<g class="chip-tick">${tick(CHIP.x + CHIP.w - 7, CHIP.y + 4.6, 1)}</g><rect class="s-ring" data-ring="${id}" x="${CHIP.x - 1.6}" y="${CHIP.y - 1.6}" width="${CHIP.w + 3.2}" height="${CHIP.h + 3.2}" style="opacity:0"/></g>` +
      `<rect class="s-other" x="${CX + CW - 18}" y="${CHIP.y}" width="15" height="${CHIP.h}"/>${bar(CX + CW - 15, CHIP.y + 3.6, 9, 1.8, "s-dim")}</g>`);
  });
  // answered: each card leaves a short green row at the foot of the pane
  ["A", "B"].forEach((id, i) => {
    const ry = SCR.h - 24 + i * 11;
    o.push(`<g data-row="${id}" style="opacity:0"><rect class="s-card" x="${CX}" y="${ry}" width="${CW}" height="9"/><rect class="s-ok" x="${CX + 2}" y="${ry + 1.5}" width="6" height="6"/>${tick(CX + 5, ry + 4.4, 0.62)}${bar(CX + 11, ry + 3.6, CW - 34 - i * 12, 1.8, "s-dim")}</g>`);
  });
  o.push(`<g data-empty style="opacity:0"><rect class="s-ok" x="${pu + pw / 2 - 7}" y="${38}" width="14" height="14"/>${tick(pu + pw / 2, 45, 1.3)}${bar(pu + pw / 2 - 14, 58, 28, 2, "s-dim")}</g>`);
  o.push(`</g>`);
  // the pointer
  o.push(`<path data-cursor class="s-cursor" d="M0 0L0 11 3 8.4 5.1 13 6.9 12.1 4.9 7.7 8.8 7.4Z" transform="translate(46 92)"/>`);
  return o.join("");
}

const body = [plinth(), stand(), monitor()];
const label = "A monitor. On the screen, an editor on the left and a chat with an agent in the middle. On the right, a pane collects the questions that reach you. Each card is a question with the answer the agent predicts, highlighted in orange, and a smaller button for another answer. The pointer clicks the prediction, the card turns green and joins the answered list.";

export default {
  id: "queue",
  fig: "Fig 2",
  tab: "One Queue",
  title: "One Queue Beside Your Chat",
  hint: "A pane beside your chat, in your editor",
  readout: "0 waiting · 2 answered, one click each",
  label,
  alt: "On a monitor, your editor and your chat with an agent work as usual. A pane beside the chat collects the questions that reach you, from every agent. Each question arrives with the answer the agent predicts, highlighted. One click on the prediction answers it and the agent carries on.",
  width: W, height: H,
  svg: figure({ width: W, height: H, label, body }),
  data: { P, TL, CARD_H, chip: [CHIP.x + CHIP.w / 2, CHIP.y + CHIP.h / 2 + 1], rest: [46, 92], away: [92, 70] },
  marks, duration,
};
