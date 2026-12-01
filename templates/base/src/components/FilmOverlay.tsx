import React from "react";
import { AbsoluteFill, useVideoConfig } from "remotion";

/** Scanlines + vignette + animated grain. Deterministic (grain seed derives from frame). */
export const FilmOverlay: React.FC<{ absFrame: number; grain?: number }> = ({ absFrame, grain = 0.07 }) => {
  const seed = absFrame % 12;
  const { width, height } = useVideoConfig();
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <AbsoluteFill
        style={{
          backgroundImage: "repeating-linear-gradient(0deg, rgba(0,0,0,0.22) 0px, rgba(0,0,0,0.22) 2px, transparent 2px, transparent 5px)",
          opacity: 0.35,
        }}
      />
      <AbsoluteFill style={{ background: "radial-gradient(120% 85% at 50% 45%, transparent 55%, rgba(0,0,0,0.78) 100%)" }} />
      <svg width={width} height={height} style={{ position: "absolute", inset: 0, opacity: grain, mixBlendMode: "overlay" }}>
        <filter id={`grain-${seed}`}>
          <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed={seed} stitchTiles="stitch" />
          <feColorMatrix type="saturate" values="0" />
        </filter>
        <rect width="100%" height="100%" filter={`url(#grain-${seed})`} />
      </svg>
    </AbsoluteFill>
  );
};
