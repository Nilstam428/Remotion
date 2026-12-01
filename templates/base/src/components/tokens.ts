// Design tokens — "Neon Dark" (social-media template v1.0.0). Promoted to shared/design-tokens/neon-dark.ts.
export const colors = {
  void: "#05060A",
  navy: "#0A0F1F",
  panel: "rgba(12, 18, 38, 0.82)",
  panelSolid: "#0C1226",
  cyan: "#00F0FF",
  magenta: "#FF2BD6",
  lime: "#B6FF3B",
  red: "#FF3B5C",
  amber: "#FFB020",
  white: "#F4F7FF",
  muted: "#7C87A6",
  line: "rgba(124, 135, 166, 0.28)",
} as const;

export const fonts = {
  display: "Anton, Impact, 'Arial Narrow', sans-serif",
  ui: "'Space Grotesk', 'Segoe UI', Arial, sans-serif",
  mono: "'JetBrains Mono', Consolas, monospace",
} as const;

// Layout safe zones live in src/layout.ts (per template preset).

export const springs = {
  snappy: { damping: 12, mass: 0.5, stiffness: 100 },
  slam: { damping: 14, mass: 0.6, stiffness: 190 },
  smooth: { damping: 200 },
  bouncy: { damping: 9, mass: 0.6, stiffness: 140 },
} as const;

export const durations = { fast: 12, medium: 28, slow: 50 } as const;

/** #RRGGBB → rgba(). */
export const alpha = (hex: string, a: number): string => {
  const h = hex.replace("#", "");
  const n = parseInt(h, 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${a})`;
};

/** Neon glow: tight core + wide bloom. */
export const glow = (color: string, strength = 1): string => {
  const s = strength;
  return [
    `0 0 ${4 * s}px ${alpha(color, 0.95)}`,
    `0 0 ${14 * s}px ${alpha(color, 0.85)}`,
    `0 0 ${36 * s}px ${alpha(color, 0.6)}`,
    `0 0 ${80 * s}px ${alpha(color, 0.35)}`,
  ].join(", ");
};

export const boxGlow = (color: string, strength = 1): string =>
  `0 0 ${10 * strength}px ${alpha(color, 0.55)}, 0 0 ${34 * strength}px ${alpha(color, 0.3)}, inset 0 0 ${18 * strength}px ${alpha(color, 0.14)}`;
