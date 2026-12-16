// Agency design tokens for code that cannot read CSS (the film). Mirror of design/tokens.css; DESIGN.md explains each.
export const COLOR = {
  ink: "#1e1e1e", ink86: "rgba(30,30,30,0.86)", graphite: "#3d3d3d", paper: "#fefefe",
  chrome: "#c4c4c4", chromeLight: "#dedede", stone: "#858585",
  ground: "#a9b8f2", ground2: "#c9e86b", groundInk: "#1e1e1e",
  mark: "#ff6a2b", ok: "#03aa5c", no: "#f5626a", blind: "#5b4fe0",
} as const;

export const FONT = {
  grotesk: '"Grotesk", "Inter Tight", "Helvetica Neue", Arial, sans-serif',
  mono: '"Mono", "JetBrains Mono", ui-monospace, Menlo, monospace',
  terminal: '"Terminal", "VT323", ui-monospace, monospace',
} as const;

// The page's type scale, in CSS px at desktop width. The film multiplies it (DESIGN.md, "The film").
export const TYPE = { display: 150, h2: 64, h3: 30, cta: 64, lead: 22, body: 17, small: 15, nav: 18, label: 12, term: 20, termBig: 40 } as const;
export const LEADING = { display: 0.8, h2: 0.9, h3: 0.9, body: 1.2 } as const;
export const TRACK = { body: "0.05em", label: "0.05em", nav: "0.03em", h3: "0.02em" } as const;
export const SPACE = [0, 3, 10, 20, 30, 50, 70, 100, 200] as const;
export const LIFT = (k = 1) => `${8 * k}px ${8 * k}px 0 0 ${COLOR.ink}`;
