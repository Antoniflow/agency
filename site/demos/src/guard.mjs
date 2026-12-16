// Fig 4. The release guard: a cart carrying a release rolls toward bollards that a gatehouse beside the track holds
// up. The agent cannot lower them; only your button can, and one yes opens one window of 60 minutes for one release.
import { k, tools, basePlate, figure } from "./common.mjs";

const W = 600, H = 380;
// Agency's own rule (agency.py): a release command runs only within PERMIT_MINUTES of the owner's yes, once per yes.
const PERMIT = 60;
const MIN_PER_S = 2; // the figure's clock: one second of animation is two minutes of the permit
const BASE = { x: -178, y: -58, w: 344, d: 100, r: 6 };
const RAIL_Y = [-13, 10];
const RAIL = { x0: -168, x1: 150 };
const GATE_X = 40;
const BOLLARDS = [-7, 0.5, 8].map((y) => [GATE_X, y]);
const BOLLARD_R = 3.4, BOLLARD_H = 30;
const CART = { x: -19, y: -16, w: 38, d: 32, r: 2 };
const STOP = GATE_X - 5 - CART.x - CART.w; // cart centre when its nose is 5 short of the bollards
const HOUSE = { x: 26, y: -50, w: 26, d: 20, r: 2 };
const TIMER = [76, -38];
const CONSOLE = { x: 104, y: -50, w: 28, d: 22, r: 2 };
const BTN = [CONSOLE.x + CONSOLE.w / 2, CONSOLE.y + CONSOLE.d / 2];

const TL = {
  a: { from: -132, in: [0.4, 2.8], bump: [3.7, 0.7], go: [8.8, 2.4], to: 118 },
  b: { from: -132, appear: 12.6, in: [12.7, 2.6] },
  press: [6.4, 0.45],
  yes: 6.7,
  down: [7.0, 1.0],
  used: 11.0,
  up: [11.5, 1.0],
};
const marks = [
  { at: 0, say: "An agent sends a release" },
  { at: 3.5, say: "A guard outside the agent holds it" },
  { at: 6.0, say: "Your yes opens one window of 60 minutes" },
  { at: 8.6, say: "The release goes through, once" },
  { at: 11.6, say: "Used: the next release waits for a new yes" },
];
const duration = 16.6;

const P = k.fitProjection([...k.boxCorners(BASE, -14, 0), [39, -40, 62], [BTN[0], BTN[1], 26]], W, H, { pad: 24, azimuth: 52 });
const { at, S, L, D, slab, cyl, screw } = tools(P);
const cam = k.cameraOf(P);

function track() {
  const out = [];
  for (const y of RAIL_Y) {
    out.push(slab({ x: RAIL.x0, y, w: RAIL.x1 - RAIL.x0, d: 3, r: 0.6 }, 0, 3, { tone: "mid" }, 2, 0.3));
    out.push(D([RAIL.x0 + 8, -60, 20, 100, RAIL.x1 - 8].map((x) => at([x, y + 1.5, 3])), { size: 0.4 }));
  }
  for (const x of [RAIL.x0 - 4, RAIL.x1]) {
    out.push(slab({ x, y: RAIL_Y[0] - 3, w: 4, d: RAIL_Y[1] - RAIL_Y[0] + 9, r: 1 }, 0, 7, { tone: "mid" }, 2, 0.5));
    out.push(D([at([x + 2, RAIL_Y[0], 7]), at([x + 2, RAIL_Y[1] + 3, 7])], { size: 0.45 }));
  }
  // sleeves the bollards sink into, and the duct to the gatehouse
  out.push(slab({ x: GATE_X - 6, y: -9, w: 12, d: 19, r: 2 }, 0, 0.6, { tone: "lo" }, 3, 0));
  out.push(slab({ x: GATE_X - 4, y: HOUSE.y + HOUSE.d, w: 8, d: RAIL_Y[0] - HOUSE.y - HOUSE.d - 1, r: 0.6 }, 0, 1.4, { tone: "mid" }, 2, 0.2));
  for (const [x, y] of BOLLARDS) out.push(`<path class="hole" d="${k.planOutline({ x: x - BOLLARD_R - 0.4, y: y - BOLLARD_R - 0.4, w: 2 * BOLLARD_R + 0.8, d: 2 * BOLLARD_R + 0.8, r: BOLLARD_R + 0.4 }, 0.6, P, 6)}"/>`);
  return out.join("");
}

// What shows of a bollard is what is above the sleeve: clip to the region above the sleeve's front half circle.
function bollard([x, y], i) {
  const front = [];
  for (let s = 0; s <= 24; s++) {
    const a = Math.atan2(cam.sinA, cam.cosA) - Math.PI / 2 + (Math.PI * s) / 24;
    front.push(k.iso([x + BOLLARD_R * Math.cos(a), y + BOLLARD_R * Math.sin(a), 0.6], P));
  }
  const top = front[0][1] - 200;
  const clip = `M${front[0][0].toFixed(2)} ${top.toFixed(2)}` + front.map(([px, py]) => `L${px.toFixed(2)} ${py.toFixed(2)}`).join("") + `L${front[front.length - 1][0].toFixed(2)} ${top.toFixed(2)}Z`;
  const body = cyl(x, y, BOLLARD_R, 0.6, BOLLARD_H, { tone: "hi", className: "c-ink" }, 20) +
    L([BOLLARD_H - 6, BOLLARD_H - 9].map((z) => k.sideArc(x, y, BOLLARD_R, z, P, 14)).join(""), { tone: "faint" }) +
    cyl(x, y, BOLLARD_R + 0.5, BOLLARD_H + 0.6, 1.4, { tone: "hi", className: "c-lime" }, 20);
  return `<clipPath id="g-bol-${i}"><path d="${clip}"/></clipPath><g clip-path="url(#g-bol-${i})"><g data-bollard="${i}">${body}</g></g>`;
}

function cart(id) {
  const out = [`<path class="iso-halo" d="${k.haloOf(k.insetPlan(CART, 2), 3, 0.1, P)}"/>`];
  for (const y of RAIL_Y) for (const x of [CART.x + 3, CART.x + CART.w - 9]) out.push(slab({ x, y: y - 1, w: 6, d: 5, r: 0.8 }, 3, 2.6, { tone: "mid" }, 2, 0.3));
  out.push(slab(CART, 5.6, 4, { tone: "mid" }, 3, 0.6));
  out.push(D([CART.x + 4, 0, CART.x + CART.w - 4].map((x) => at([x, CART.y + CART.d - 2, 9.6])), { size: 0.4 }));
  const crate = { x: CART.x + 5, y: CART.y + 5, w: CART.w - 10, d: CART.d - 10, r: 1 };
  out.push(slab(crate, 9.6, 18, { tone: "hi", className: "c-lime" }, 3, 0.8, ));
  out.push(L(k.sideSeam(crate, 20, P, 3), { tone: "mid" }));
  out.push(L(k.lineOnTop([crate.x + crate.w / 2, crate.y], [crate.x + crate.w / 2, crate.y + crate.d], 27.6, P), { tone: "mid" }));
  out.push(L(k.lineOnTop([crate.x, crate.y + crate.d / 2], [crate.x + crate.w, crate.y + crate.d / 2], 27.6, P), { tone: "mid" }));
  // a buffer on the nose
  out.push(slab({ x: CART.x + CART.w, y: -5, w: 2.4, d: 10, r: 0.8 }, 5.8, 3.4, { tone: "mid" }, 2, 0.3));
  return `<g data-cart="${id}" style="opacity:${id === "a" ? 1 : 0}">${out.join("")}</g>`;
}

function gatehouse() {
  const out = [`<path class="iso-halo" d="${k.haloOf(HOUSE, 0, 1, P)}"/>`];
  out.push(slab(HOUSE, 0, 46, { tone: "mid" }, 3, 1));
  out.push(L(k.sideSeam(HOUSE, 10, P, 3) + k.sideSeam(HOUSE, 38, P, 3), { tone: "faint" }));
  const hatch = { x: HOUSE.x + 5, z: 30, w: 16, h: 16 };
  out.push(L(k.pathOf([[hatch.x, HOUSE.y + HOUSE.d, 14], [hatch.x + hatch.w, HOUSE.y + HOUSE.d, 14], [hatch.x + hatch.w, HOUSE.y + HOUSE.d, 30], [hatch.x, HOUSE.y + HOUSE.d, 30]].map((p) => at(p)), true), { tone: "lo" }));
  out.push(D([[hatch.x + 2, 16], [hatch.x + hatch.w - 2, 16], [hatch.x + 2, 28], [hatch.x + hatch.w - 2, 28]].map(([x, z]) => at([x, HOUSE.y + HOUSE.d, z])), { size: 0.4 }));
  out.push(slab({ x: HOUSE.x - 1.5, y: HOUSE.y - 1.5, w: HOUSE.w + 3, d: HOUSE.d + 3, r: 2.4 }, 46, 2.4, { tone: "mid" }, 3, 0.5));
  out.push(cyl(39, -40, 5.6, 48.4, 2, { tone: "mid" }));
  out.push(`<g data-light>${cyl(39, -40, 4.4, 50.4, 6, { tone: "hi" })}</g>`);
  out.push(cyl(39, -40, 5, 56.4, 1.4, { tone: "mid" }));
  return out.join("");
}

function timer() {
  const [x, y] = TIMER;
  const out = [];
  out.push(cyl(x, y, 6, 0, 1.6, { tone: "lo" }));
  out.push(cyl(x, y, 2.6, 1.6, 20, { tone: "mid", crease: "none" }, 16));
  out.push(cyl(x, y, 12, 21.6, 6, { tone: "hi" }, 48, 0.6));
  out.push(L(k.knurl(x, y, 12, 25, 27.6, 60, P, 0.3), { tone: "lo" }));
  out.push(L(k.ring(x, y, 10.4, 27.6, P, 48), { tone: "lo" }));
  const t = k.radialTicks(x, y, 9.6, 60, 5, 27.6, [0.8, 2], P);
  out.push(L(t.minor, { tone: "lo" }), L(t.major, { tone: "mid" }));
  out.push(`<path data-window class="window" d=""/>`);
  out.push(`<path data-needle class="iso-line" data-tone="lit" data-free="start" style="stroke-width:1.2" d=""/>`);
  out.push(L(k.ring(x, y, 1.2, 27.7, P, 12), { tone: "hi" }));
  return out.join("");
}

function consoleBox() {
  const out = [`<path class="iso-halo" d="${k.haloOf(CONSOLE, 0, 1, P)}"/>`];
  out.push(slab(CONSOLE, 0, 14, { tone: "mid" }, 3, 0.8));
  out.push(L(k.planOutline(k.insetPlan(CONSOLE, 2.4), 14, P), { tone: "faint" }));
  out.push(D(k.corners(CONSOLE, 3.6).map(([x, y]) => at([x, y, 14])), { size: 0.45 }));
  out.push(cyl(BTN[0], BTN[1], 8, 14, 2.4, { tone: "mid" }, 28, 0.4));
  out.push(L(k.ring(BTN[0], BTN[1], 6.6, 16.4, P, 28), { tone: "lo" }));
  out.push(`<g data-button>${cyl(BTN[0], BTN[1], 6, 16.4, 4.2, { tone: "hi", className: "c-mark" }, 28, 0.6)}</g>`);
  // the cable to the gatehouse, on the floor behind the track
  const pts = [[CONSOLE.x, -31, 5], [CONSOLE.x - 3, -31, 0.4], [HOUSE.x + HOUSE.w + 3, -31, 0.4], [HOUSE.x + HOUSE.w, -31, 5]].map((p) => at(p));
  out.push(k.wireSvg(pts[0], pts[3], { via: pts.slice(1, 3), tone: "mid", size: 0.9 }));
  return out.join("");
}

const body = [
  basePlate(P, BASE, { ruler: false }),
  gatehouse(), timer(), consoleBox(),
  track(),
  `<g data-slot="behind">${cart("b")}${cart("a")}</g>`,
  BOLLARDS.map((b, i) => bollard(b, i)).join(""),
  `<g data-slot="ahead"></g>`,
  // your pointer, which presses the button: the only thing that opens the gate
  `<path data-hand class="s-cursor" d="M0 0L0 11 3 8.4 5.1 13 6.9 12.1 4.9 7.7 8.8 7.4Z" style="opacity:0"/>`,
];
const label = "A track on a bench. A cart carrying a crate, a release, rolls toward three bollards. A gatehouse beside the track holds the bollards up; it is not part of the cart. Behind the track, a console with an orange button, wired to the gatehouse, and a timer dial. Your pointer presses the button, which lowers the bollards for one release within 60 minutes. The cart passes, the bollards rise again, and the next cart waits.";

export default {
  id: "guard",
  fig: "Fig 4",
  tab: "Release Guard",
  title: "The Release Guard",
  hint: "Only your yes lets a release through",
  readout: marks[marks.length - 1].say,
  label,
  alt: "An agent tries to release. A guard that runs outside the agent, so the agent cannot switch it off, holds the release command. Your yes opens one window of 60 minutes for one release. Once it has gone through, the next release waits for a new yes. Money, legal, pricing, releases and anything irreversible always come back to you.",
  width: W, height: H,
  svg: figure({ width: W, height: H, label, body }),
  data: { P, TL, BTN, STOP, GATE_X, CART, BOLLARD_H, TIMER, PERMIT, MIN_PER_S, timerZ: 27.7 },
  marks, duration,
};
