import React from "react";
import { Easing, Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";

// The page's dark palette and type (site/index.html), so the video and the page read as one thing.
export const C = {
  bg: "#141414", panel: "#1a1a1a", soft: "#1d1d1d", rule: "#303030", text: "#ececec", muted: "#a3a3a3",
  accent: "#6aa8f0", ok: "#4cc27a", warn: "#e0a243", err: "#ef6b60",
};
export const SERIF = '"Iowan Old Style", "Charter", "Source Serif Pro", Georgia, serif';
export const SANS = '-apple-system, BlinkMacSystemFont, "Segoe UI", "Helvetica Neue", Arial, sans-serif';
export const MONO = 'ui-monospace, "SF Mono", Menlo, Consolas, monospace';

const ease = Easing.bezier(0.22, 1, 0.36, 1);

// 0 to 1 over `dur` frames from `at`, eased.
export const useIn = (at: number, dur = 18) => {
  const f = useCurrentFrame();
  return interpolate(f, [at, at + dur], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: ease });
};
export const useOut = (at: number, dur = 14) => 1 - useIn(at, dur);

export const Rise: React.FC<{ at: number; dist?: number; dur?: number; out?: number; style?: React.CSSProperties; children: React.ReactNode }> = ({ at, dist = 18, dur = 20, out, style, children }) => {
  const a = useIn(at, dur);
  const b = useOut(out ?? 1e9);
  return <div style={{ opacity: a * b, transform: `translateY(${(1 - a) * dist}px)`, ...style }}>{children}</div>;
};

export const s = (sec: number) => Math.round(sec * 30);

export const Label: React.FC<{ text: string }> = ({ text }) => {
  const a = useIn(4, 20);
  if (!text) return null;
  return (
    <div style={{ position: "absolute", top: 54, left: 80, opacity: a, fontFamily: SANS, fontSize: 22, letterSpacing: 2.4,
      textTransform: "uppercase", color: C.muted, fontWeight: 600 }}>{text}</div>
  );
};

export const Fictional: React.FC = () => {
  const a = useIn(4, 20);
  return (
    <div style={{ position: "absolute", top: 46, right: 80, opacity: a, fontFamily: SANS, fontSize: 20, color: C.muted,
      border: `1.5px dashed ${C.rule}`, borderRadius: 999, padding: "8px 18px" }}>Fictional demo data</div>
  );
};

// A crop of a real panel screenshot (2880 px wide, captured at 2x). crop is [x, y, w, h] in image pixels.
export const Shot: React.FC<{ src: string; crop: [number, number, number, number]; width: number; children?: (k: number) => React.ReactNode; style?: React.CSSProperties }> = ({ src, crop, width, children, style }) => {
  const [x, y, w, h] = crop;
  const k = width / w;
  return (
    <div style={{ position: "relative", width, height: h * k, overflow: "hidden", borderRadius: 18, background: C.panel,
      boxShadow: "0 30px 80px rgba(0,0,0,0.55), 0 0 0 1px #2a2a2a", ...style }}>
      <Img src={staticFile(`shots/${src}`)} style={{ position: "absolute", left: -x * k, top: -y * k, width: 2880 * k }} />
      {children ? children(k) : null}
    </div>
  );
};

// A highlight ring over part of a Shot, in image pixels relative to the crop's origin.
export const Ring: React.FC<{ k: number; origin: [number, number]; box: [number, number, number, number]; at: number; out?: number; color?: string }> = ({ k, origin, box, at, out, color = C.accent }) => {
  const f = useCurrentFrame();
  const a = useIn(at, 14) * useOut(out ?? 1e9);
  const pulse = 0.5 + 0.5 * Math.sin((f - at) / 9);
  const [bx, by, bw, bh] = box;
  const pad = 10;
  return (
    <div style={{ position: "absolute", left: (bx - origin[0]) * k - pad, top: (by - origin[1]) * k - pad, width: bw * k + 2 * pad,
      height: bh * k + 2 * pad, borderRadius: 14, opacity: a, border: `3px solid ${color}`,
      boxShadow: `0 0 ${18 + 14 * pulse}px ${color}66`, transform: `scale(${0.96 + 0.04 * a})` }} />
  );
};

// A camera move over a still: scale and pan, slow.
export const useDrift = (from: number, len: number, z0 = 1, z1 = 1.04) => {
  const f = useCurrentFrame();
  return interpolate(f, [from, from + len], [z0, z1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
};

export const Spring: React.FC<{ at: number; children: React.ReactNode; style?: React.CSSProperties }> = ({ at, children, style }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const v = spring({ frame: f - at, fps, config: { damping: 16, stiffness: 120 } });
  return <div style={{ transform: `scale(${0.6 + 0.4 * v})`, opacity: Math.min(1, v * 1.4), ...style }}>{children}</div>;
};

export const Terminal: React.FC<{ title: string; width: number; children: React.ReactNode; style?: React.CSSProperties }> = ({ title, width, children, style }) => (
  <div style={{ width, background: "#0d0d0d", borderRadius: 16, boxShadow: "0 30px 80px rgba(0,0,0,0.6), 0 0 0 1px #2a2a2a",
    overflow: "hidden", ...style }}>
    <div style={{ height: 46, background: "#1b1b1b", display: "flex", alignItems: "center", padding: "0 18px", gap: 9 }}>
      {["#ef6b60", "#e0a243", "#4cc27a"].map((c) => <div key={c} style={{ width: 13, height: 13, borderRadius: 7, background: c, opacity: 0.8 }} />)}
      <div style={{ flex: 1, textAlign: "center", fontFamily: SANS, fontSize: 19, color: C.muted, marginRight: 60 }}>{title}</div>
    </div>
    <div style={{ padding: "26px 32px 30px", fontFamily: MONO, fontSize: 25, lineHeight: 1.55, color: C.text }}>{children}</div>
  </div>
);

// Text typed at a steady pace from `at`, with a caret while typing.
export const Typed: React.FC<{ text: string; at: number; cps?: number; color?: string }> = ({ text, at, cps = 38, color }) => {
  const f = useCurrentFrame();
  const n = Math.max(0, Math.min(text.length, Math.floor(((f - at) / 30) * cps)));
  if (f < at) return null;
  const typing = n < text.length;
  return <span style={{ color }}>{text.slice(0, n)}{typing ? <span style={{ background: C.text, color: C.text }}>_</span> : null}</span>;
};
