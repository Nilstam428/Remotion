import React from "react";
import { useCurrentFrame, useVideoConfig } from "remotion";
import { slam } from "./animation";
import { colors, fonts, glow } from "./tokens";

export interface SlamTextProps {
  /** Scene-relative frame where the word lands (usually wordFrame()). */
  at: number;
  children: React.ReactNode;
  size: number;
  color?: string;
  glowColor?: string;
  glowStrength?: number;
  font?: "display" | "ui" | "mono";
  weight?: number;
  from?: number;
  letterSpacing?: number;
  style?: React.CSSProperties;
}

/** Kinetic slam-in text: scale + blur + opacity on a spring. */
export const SlamText: React.FC<SlamTextProps> = ({
  at,
  children,
  size,
  color = colors.white,
  glowColor,
  glowStrength = 1,
  font = "display",
  weight = 400,
  from = 1.4,
  letterSpacing = 0,
  style,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = slam(frame, at, fps, from);
  if (!s.visible) return null;
  return (
    <div
      style={{
        fontFamily: fonts[font],
        fontWeight: weight,
        fontSize: size,
        lineHeight: 1,
        color,
        letterSpacing,
        textTransform: font === "display" ? "uppercase" : undefined,
        textShadow: glowColor ? glow(glowColor, glowStrength) : "0 6px 24px rgba(0,0,0,0.6)",
        opacity: s.opacity,
        scale: s.scale,
        filter: s.blur > 0.3 ? `blur(${s.blur}px)` : undefined,
        whiteSpace: "nowrap",
        ...style,
      }}
    >
      {children}
    </div>
  );
};

/** Small uppercase label with letter spacing (e.g. "ILLUSTRATIVE SCENARIO"). */
export const Tag: React.FC<{ children: React.ReactNode; color?: string; style?: React.CSSProperties }> = ({ children, color = colors.muted, style }) => (
  <div
    style={{
      fontFamily: fonts.mono,
      fontWeight: 500,
      fontSize: 28,
      letterSpacing: 4,
      color,
      textTransform: "uppercase",
      ...style,
    }}
  >
    {children}
  </div>
);
