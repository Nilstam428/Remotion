import React from "react";
import { AbsoluteFill, interpolate, random, useVideoConfig } from "remotion";
import { clamp } from "./animation";
import { alpha, colors } from "./tokens";

export type CutKind = "none" | "cut_glitch" | "white_flash" | "zoom_through";

const GLITCH_FRAMES = 6;

/** Style for the scene content wrapper during a glitch cut: RGB-split ghosts + horizontal jitter. */
export const glitchStyle = (frame: number, at = 0, seed = "g"): React.CSSProperties => {
  const t = frame - at;
  if (t < 0 || t >= GLITCH_FRAMES) return {};
  const k = 1 - t / GLITCH_FRAMES;
  const dx = (6 + random(`${seed}${frame}dx`) * 18) * k;
  const jx = (random(`${seed}${frame}jx`) * 2 - 1) * 26 * k;
  return {
    translate: `${jx}px 0px`,
    filter: `drop-shadow(${dx}px 0 0 ${alpha(colors.magenta, 0.75)}) drop-shadow(${-dx}px 0 0 ${alpha(colors.cyan, 0.75)})`,
  };
};

/** Overlay bands / flashes for scene entrances. */
export const CutOverlay: React.FC<{ kind: CutKind; frame: number; seed?: string }> = ({ kind, frame, seed = "c" }) => {
  const { width, height } = useVideoConfig();
  if (kind === "white_flash") {
    const o = interpolate(frame, [0, 1, 5], [1, 0.95, 0], clamp);
    return o > 0 ? <AbsoluteFill style={{ backgroundColor: "#FFFFFF", opacity: o }} /> : null;
  }
  if (kind !== "cut_glitch" || frame >= GLITCH_FRAMES) return null;
  const k = 1 - frame / GLITCH_FRAMES;
  const bands = Array.from({ length: 7 }, (_, i) => {
    const y = random(`${seed}-by-${i}-${frame}`) * height;
    const h = 8 + random(`${seed}-bh-${i}-${frame}`) * 90;
    const x = (random(`${seed}-bx-${i}-${frame}`) * 2 - 1) * 140;
    const c = i % 2 ? colors.cyan : colors.magenta;
    return { y, h, x, c };
  });
  return (
    <AbsoluteFill style={{ pointerEvents: "none", mixBlendMode: "screen" }}>
      {frame < 2 ? <AbsoluteFill style={{ backgroundColor: alpha(colors.white, 0.18 * k) }} /> : null}
      {bands.map((b, i) => (
        <div
          key={i}
          style={{
            position: "absolute",
            left: b.x,
            top: b.y,
            width,
            height: b.h,
            backgroundColor: alpha(b.c, 0.35 * k),
          }}
        />
      ))}
    </AbsoluteFill>
  );
};
