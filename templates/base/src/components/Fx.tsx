import React from "react";
import { Easing, interpolate, random, useVideoConfig } from "remotion";
import { clamp } from "./animation";
import { alpha } from "./tokens";

/** Expanding neon rings from a point, starting at `at`. */
export const Shockwave: React.FC<{ frame: number; at: number; x: number; y: number; colors: string[]; maxR?: number; dur?: number }> = ({
  frame,
  at,
  x,
  y,
  colors,
  maxR = 950,
  dur = 32,
}) => (
  <>
    {colors.map((c, i) => {
      const t = frame - at - i * 4;
      if (t < 0 || t > dur) return null;
      const r = interpolate(t, [0, dur], [30, maxR], { ...clamp, easing: Easing.out(Easing.cubic) });
      const o = interpolate(t, [0, dur * 0.2, dur], [0, 1, 0], clamp);
      const w = interpolate(t, [0, dur], [26, 2], clamp);
      return (
        <div
          key={i}
          style={{
            position: "absolute",
            left: x - r,
            top: y - r,
            width: r * 2,
            height: r * 2,
            borderRadius: "50%",
            border: `${w}px solid ${c}`,
            opacity: o,
            boxShadow: `0 0 40px ${alpha(c, 0.7)}, inset 0 0 40px ${alpha(c, 0.4)}`,
          }}
        />
      );
    })}
  </>
);

/** Radial particle burst (deterministic). */
export const Burst: React.FC<{ frame: number; at: number; x: number; y: number; colors: string[]; count?: number; seed: string; spread?: number }> = ({
  frame,
  at,
  x,
  y,
  colors,
  count = 36,
  seed,
  spread = 800,
}) => {
  const t = frame - at;
  if (t < 0 || t > 50) return null;
  return (
    <>
      {Array.from({ length: count }, (_, i) => {
        const ang = random(`${seed}a${i}`) * Math.PI * 2;
        const dist = (0.35 + random(`${seed}d${i}`) * 0.65) * spread;
        const p = interpolate(t, [0, 40], [0, 1], { ...clamp, easing: Easing.out(Easing.exp) });
        const len = 10 + random(`${seed}l${i}`) * 40;
        const c = colors[i % colors.length]!;
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: x + Math.cos(ang) * dist * p,
              top: y + Math.sin(ang) * dist * p,
              width: len,
              height: 4,
              borderRadius: 2,
              backgroundColor: c,
              rotate: `${(ang * 180) / Math.PI}deg`,
              opacity: interpolate(t, [0, 6, 45], [0, 1, 0], clamp),
              boxShadow: `0 0 12px ${c}`,
            }}
          />
        );
      })}
    </>
  );
};

/** Circular arc (SVG) drawn from -90° clockwise by `progress` (0..1), with optional arrowhead. */
export const Arc: React.FC<{ cx: number; cy: number; r: number; progress: number; color: string; width: number; rotation?: number; arrow?: boolean }> = ({
  cx,
  cy,
  r,
  progress,
  color,
  width,
  rotation = 0,
  arrow = false,
}) => {
  const { width: W, height: H } = useVideoConfig();
  const c = 2 * Math.PI * r;
  const endAng = -Math.PI / 2 + progress * Math.PI * 2;
  const ax = cx + Math.cos(endAng) * r;
  const ay = cy + Math.sin(endAng) * r;
  const tangent = (endAng * 180) / Math.PI + 90;
  return (
    <svg width={W} height={H} style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}>
      <g transform={`rotate(${rotation} ${cx} ${cy})`} style={{ filter: `drop-shadow(0 0 10px ${color}) drop-shadow(0 0 26px ${alpha(color, 0.6)})` }}>
        <circle
          cx={cx}
          cy={cy}
          r={r}
          fill="none"
          stroke={color}
          strokeWidth={width}
          strokeLinecap="round"
          strokeDasharray={`${c * progress} ${c}`}
          transform={`rotate(-90 ${cx} ${cy})`}
        />
        {arrow && progress > 0.02 ? (
          <polygon
            points={`0,${-width * 2.4} ${width * 2.6},0 0,${width * 2.4}`}
            fill={color}
            transform={`translate(${ax} ${ay}) rotate(${tangent})`}
          />
        ) : null}
      </g>
    </svg>
  );
};
