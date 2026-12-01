import React from "react";
import { AbsoluteFill, interpolate, random, useVideoConfig } from "remotion";
import { alpha, colors } from "./tokens";
import { beatPulse, clamp } from "./animation";

export interface NeonBackgroundProps {
  /** Absolute composition frame (keeps motion continuous across scene cuts). */
  absFrame: number;
  /** 0..1 overall brightness of grid/particles. */
  intensity: number;
  accent: string;
  /** Absolute frame ranges in which the grid pulses on the beat. */
  pulseRanges?: [number, number][];
  beatFrames?: number;
}

const PARTICLES = Array.from({ length: 42 }, (_, i) => ({
  x: random(`px${i}`),
  y0: random(`py${i}`),
  speed: 0.6 + random(`ps${i}`) * 2.2,
  size: 2 + random(`pz${i}`) * 5,
  phase: random(`pp${i}`) * Math.PI * 2,
  hue: random(`ph${i}`) > 0.55 ? colors.magenta : colors.cyan,
}));

export const NeonBackground: React.FC<NeonBackgroundProps> = ({ absFrame, intensity, accent, pulseRanges = [], beatFrames = 15 }) => {
  const { width: W, height: H } = useVideoConfig();
  const inPulse = pulseRanges.some(([a, b]) => absFrame >= a && absFrame < b);
  const pulse = inPulse ? beatPulse(absFrame, beatFrames) : 0;
  const gridOpacity = (0.28 + 0.45 * intensity) * intensity * (1 + pulse * 0.7);
  const scroll = (absFrame * (2 + 6 * intensity)) % 120;

  return (
    <AbsoluteFill style={{ backgroundColor: colors.void, overflow: "hidden" }}>
      <AbsoluteFill
        style={{
          background: `radial-gradient(120% 70% at 50% 28%, ${colors.navy} 0%, ${colors.void} 72%)`,
        }}
      />
      {/* accent wash */}
      <AbsoluteFill
        style={{
          background: `radial-gradient(90% 45% at 50% 62%, ${alpha(accent, 0.16 * intensity + 0.1 * pulse)} 0%, transparent 70%)`,
        }}
      />
      {/* perspective floor grid */}
      <div
        style={{
          position: "absolute",
          left: -W,
          width: W * 3,
          top: H * 0.615,
          height: H * 0.78,
          transform: "perspective(700px) rotateX(74deg)",
          transformOrigin: "50% 0%",
          opacity: gridOpacity,
          backgroundImage: `linear-gradient(${alpha(colors.cyan, 0.9)} 2px, transparent 2px), linear-gradient(90deg, ${alpha(colors.magenta, 0.75)} 2px, transparent 2px)`,
          backgroundSize: "120px 120px",
          backgroundPosition: `0px ${scroll}px`,
          maskImage: "linear-gradient(to bottom, transparent 0%, black 35%, black 100%)",
          WebkitMaskImage: "linear-gradient(to bottom, transparent 0%, black 35%, black 100%)",
        }}
      />
      {/* ceiling grid (mirrored, fainter) */}
      <div
        style={{
          position: "absolute",
          left: -W,
          width: W * 3,
          top: -H * 0.78 + H * 0.22,
          height: H * 0.78,
          transform: "perspective(700px) rotateX(-74deg)",
          transformOrigin: "50% 100%",
          opacity: gridOpacity * 0.35,
          backgroundImage: `linear-gradient(${alpha(colors.cyan, 0.8)} 2px, transparent 2px), linear-gradient(90deg, ${alpha(colors.cyan, 0.5)} 2px, transparent 2px)`,
          backgroundSize: "120px 120px",
          backgroundPosition: `0px ${-scroll}px`,
          maskImage: "linear-gradient(to top, transparent 0%, black 40%, black 100%)",
          WebkitMaskImage: "linear-gradient(to top, transparent 0%, black 40%, black 100%)",
        }}
      />
      {/* horizon glow */}
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          top: H * 0.604,
          height: 40,
          background: `linear-gradient(90deg, transparent, ${alpha(accent, 0.55 * intensity + 0.3 * pulse)}, transparent)`,
          filter: "blur(18px)",
        }}
      />
      {/* particles */}
      {PARTICLES.map((p, i) => {
        const y = (((p.y0 * H - absFrame * p.speed * (0.4 + intensity)) % H) + H) % H;
        const tw = 0.45 + 0.55 * Math.sin(absFrame * 0.08 + p.phase);
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: p.x * W,
              top: y,
              width: p.size,
              height: p.size,
              borderRadius: "50%",
              backgroundColor: p.hue,
              opacity: interpolate(tw * intensity, [0, 1], [0.05, 0.75], clamp),
              boxShadow: `0 0 ${p.size * 3}px ${p.hue}`,
            }}
          />
        );
      })}
    </AbsoluteFill>
  );
};
