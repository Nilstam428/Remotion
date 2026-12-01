// Design tokens — "Royal Warm" (royal-reel preset). Cream → brown gradient with antique-gold accents.
// The neon-kit key names (cyan, magenta, …) are kept so the shared base components still compile;
// they map onto the warm palette here.
export const colors = {
  // warm palette
  cream: "#F7EFE2",
  creamDeep: "#EADBC3",
  sand: "#D9C3A0",
  caramel: "#B88A5A",
  brown: "#6B4426",
  espresso: "#2E1C10",
  ink: "#24160C",
  gold: "#C9973A",
  goldLight: "#E8C77A",
  goldDeep: "#9A6B1F",
  alert: "#B4432F",
  // neon-kit compatibility
  void: "#1E130A",
  navy: "#3A2516",
  panel: "rgba(255, 250, 240, 0.86)",
  panelSolid: "#FFF9EF",
  cyan: "#C9973A",
  magenta: "#9A6B1F",
  lime: "#7A9A3A",
  red: "#B4432F",
  amber: "#E8C77A",
  white: "#FFFBF4",
  muted: "#8C735A",
  line: "rgba(107, 68, 38, 0.22)",
} as const;

export const fonts = {
  /** Royal serif — headlines, accent words (italic). */
  serif: "'Playfair Display', Georgia, 'Times New Roman', serif",
  /** Clean geometric sans — captions, labels, details. */
  ui: "Poppins, 'Segoe UI', Arial, sans-serif",
  // neon-kit compatibility
  display: "'Playfair Display', Georgia, serif",
  mono: "Poppins, 'Segoe UI', Arial, sans-serif",
} as const;

/** Warm gradients used by backgrounds and cards. */
export const gradients = {
  /** Main reel background: cream at the top melting into brown. */
  reel: "linear-gradient(180deg, #FBF5EA 0%, #F1E3CC 38%, #C9A57A 74%, #6B4426 100%)",
  /** Intro/outro: deeper, more cinematic. */
  hero: "radial-gradient(120% 80% at 50% 38%, #FBF3E4 0%, #E8D3B1 42%, #8E6239 82%, #3F2715 100%)",
  gold: "linear-gradient(135deg, #F0D58E 0%, #C9973A 45%, #8C5E1A 100%)",
} as const;

export const springs = {
  snappy: { damping: 12, mass: 0.5, stiffness: 100 },
  slam: { damping: 14, mass: 0.6, stiffness: 190 },
  smooth: { damping: 200 },
  bouncy: { damping: 9, mass: 0.6, stiffness: 140 },
  royal: { damping: 18, mass: 0.8, stiffness: 120 },
} as const;

export const durations = { fast: 12, medium: 28, slow: 50 } as const;

/** #RRGGBB → rgba(). */
export const alpha = (hex: string, a: number): string => {
  const h = hex.replace("#", "");
  const n = parseInt(h, 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${a})`;
};

/** Soft warm glow (used sparingly — this preset is about elegance, not neon). */
export const glow = (color: string, strength = 1): string =>
  [`0 0 ${6 * strength}px ${alpha(color, 0.55)}`, `0 0 ${22 * strength}px ${alpha(color, 0.3)}`].join(", ");

export const boxGlow = (color: string, strength = 1): string =>
  `0 ${10 * strength}px ${30 * strength}px ${alpha("#2E1C10", 0.22)}, 0 0 0 ${2 * strength}px ${alpha(color, 0.55)}`;

/** Card shadow for floating elements on the cream background. */
export const softShadow = "0 18px 50px rgba(46, 28, 16, 0.28), 0 4px 12px rgba(46, 28, 16, 0.16)";
