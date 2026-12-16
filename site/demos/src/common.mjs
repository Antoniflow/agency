// Shared drawing helpers for the demos. Geometry comes from the anatomy kit (iso-kit.mjs, MIT, see LICENSE-iso-kit).
import * as k from "./iso-kit.mjs";

export { k };

export function tools(P) {
  const at = (point) => k.iso(point, P);
  const S = (paths, style) => k.solidSvg(paths, style);
  const L = (d, style) => k.lineSvg(d, style);
  const D = (points, style) => k.dotsSvg(points, style);
  const depth = (x, y, z = 0) => k.depthOf([x, y, z], P);
  const byDepth = (points) => [...points].sort((a, b) => depth(a[0], a[1]) - depth(b[0], b[1]));
  const slab = (plan, z, h, style = {}, steps = 3, bevel = 0.5) => S(k.slabOf(plan, z, h, P, steps, bevel), style);
  const cyl = (x, y, r, z, h, style = {}, steps = 18, bevel = 0) => S(k.cylinder(x, y, r, z, h, P, steps, bevel), style);
  const screw = (x, y, z, r = 1.6) => L(k.ring(x, y, r, z, P, 14), { tone: "lo" }) + D([at([x, y, z])], { size: 0.45, tone: "mid" });
  return { at, S, L, D, depth, byDepth, slab, cyl, screw };
}

// A heavy base plate on four feet with a groove, corner screws, a ruler strip and a label plate.
export function basePlate(P, plan, { h = 10, feet = 18, ruler = true, label = null } = {}) {
  const { at, S, L, D, byDepth, slab, cyl, screw } = tools(P);
  const out = [`<path class="iso-halo" d="${k.haloOf(plan, -h - 4, h, P)}"/>`];
  for (const [x, y] of byDepth(k.corners(plan, feet))) {
    out.push(cyl(x, y, 6, -h - 4, 1.4, { tone: "lo" }));
    out.push(cyl(x, y, 4.6, -h - 2.6, 2.6, { tone: "mid" }));
  }
  out.push(slab(plan, -h, h, { tone: "mid" }, 6, 1.4));
  out.push(L(k.planOutline(k.insetPlan(plan, 5), 0, P), { tone: "faint" }));
  for (const [x, y] of k.corners(plan, 10)) out.push(screw(x, y, 0, 2));
  if (ruler) {
    const strip = { x: plan.x + 22, y: plan.y + plan.d - 13, w: plan.w * 0.42, d: 6, r: 1 };
    out.push(slab(strip, 0, 0.6, { tone: "lo", crease: "none" }, 3, 0));
    const t = k.topTicks(strip.x + 4, strip.x + strip.w - 4, 4, 5, strip.y + 0.6, 0.6, [1.8, 3.4], P);
    out.push(L(t.minor, { tone: "lo" }), L(t.major, { tone: "mid" }));
    out.push(D([at([strip.x + 2, strip.y + 3, 0.6]), at([strip.x + strip.w - 2, strip.y + 3, 0.6])], { size: 0.4 }));
  }
  if (label) {
    const lp = label;
    out.push(slab(lp, 0, 0.8, { tone: "lo" }, 4, 0));
    out.push(L(k.planOutline(k.insetPlan(lp, 1.4), 0.8, P), { tone: "faint" }));
    [0.7, 0.5, 0.6].forEach((share, i) => {
      const y = lp.y + 3.4 + i * ((lp.d - 6.8) / 2);
      out.push(L(k.lineOnTop([lp.x + 4, y], [lp.x + 4 + (lp.w - 8) * share, y], 0.8, P), { tone: "lo", free: true }));
    });
    out.push(D([at([lp.x + 2, lp.y + lp.d / 2, 0.8]), at([lp.x + lp.w - 2, lp.y + lp.d / 2, 0.8])], { size: 0.4 }));
  }
  return out.join("");
}

// A ball drawn at the origin, to be moved with a translate. Light from the upper left: a shaded crescent lower right.
export function ballSvg(P, r, cls = "c-blue", extra = "") {
  const R = r * k.cameraOf(P).k;
  const o = R * 0.42;
  const d = o * Math.SQRT2;
  const h = Math.sqrt(R * R - (d / 2) * (d / 2));
  const m = [-o / 2, -o / 2];
  const n = [Math.SQRT1_2, -Math.SQRT1_2];
  const p1 = [m[0] + h * n[0], m[1] + h * n[1]];
  const p2 = [m[0] - h * n[0], m[1] - h * n[1]];
  const f = (v) => v.toFixed(2);
  const crescent = `M${f(p1[0])} ${f(p1[1])}A${f(R)} ${f(R)} 0 0 1 ${f(p2[0])} ${f(p2[1])}A${f(R)} ${f(R)} 0 0 0 ${f(p1[0])} ${f(p1[1])}Z`;
  return `<g class="ball ${cls}"${extra}><circle class="b-fill" r="${f(R)}"/><path class="b-shade" d="${crescent}"/><circle class="b-spec" cx="${f(-R * 0.38)}" cy="${f(-R * 0.4)}" r="${f(R * 0.2)}"/><circle class="b-edge" r="${f(R)}"/></g>`;
}

export function figure({ width, height, label, body }) {
  return k.figureSvg({ width, height, label, body });
}
