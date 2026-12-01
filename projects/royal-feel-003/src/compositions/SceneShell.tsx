import React from "react";
import { AbsoluteFill, Easing, Sequence, interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { Audio } from "@remotion/media";
import { getScene, voIntervals, type SceneId, type TransitionKind } from "../data/plan";
import { music } from "../data/music";
import { SCENES } from "../scenes";
import { ReelScene } from "../scenes/ReelScene";
import { WarmBackground } from "../components/Royal";
import { DEFAULT_DUCKING, SFX_VOLUME, VO_VOLUME, buildDuckingCurve } from "../components/audioMix";
import { clamp } from "../components/animation";
import { videoConfig } from "../videoConfig";

let duckCache: Float32Array | null = null;
/** Per-frame music volume (ducked under narration). */
export const musicVolumeAt = (absFrame: number): number => {
  duckCache ??= buildDuckingCurve(videoConfig.durationInFrames, voIntervals, { ...DEFAULT_DUCKING, dropFrame: music.dropFrame });
  return duckCache[Math.min(Math.max(absFrame, 0), duckCache.length - 1)]!;
};

/** Entrance styling for the scene content. */
const enterStyle = (kind: TransitionKind, frame: number): React.CSSProperties => {
  if (kind === "fade") return { opacity: interpolate(frame, [0, 10], [0, 1], clamp) };
  if (kind === "zoom_through") {
    const t = interpolate(frame, [0, 12], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
    return { scale: interpolate(t, [0, 1], [1.15, 1]), opacity: t, filter: `blur(${(1 - t) * 10}px)` };
  }
  return {};
};

/** Gold diagonal wipe / soft flash over the cut. */
const CutLayer: React.FC<{ kind: TransitionKind; frame: number }> = ({ kind, frame }) => {
  const { width } = useVideoConfig();
  if (kind === "gold_wipe" && frame < 14) {
    const x = interpolate(frame, [0, 14], [-0.2, 1.3], { ...clamp, easing: Easing.inOut(Easing.cubic) });
    return (
      <AbsoluteFill style={{ pointerEvents: "none", overflow: "hidden" }}>
        <div
          style={{
            position: "absolute",
            top: -300,
            bottom: -300,
            left: 0,
            width: width * 0.6,
            transform: `translateX(${x * width - width * 0.3}px) rotate(14deg)`,
            // soft edges via the gradient itself — a CSS blur filter here tanks playback
            background: `linear-gradient(90deg, transparent 0%, rgba(201,151,58,0.85) 25%, #E8C77A 50%, rgba(201,151,58,0.85) 75%, transparent 100%)`,
          }}
        />
      </AbsoluteFill>
    );
  }
  if (kind === "white_flash" && frame < 6) {
    return <AbsoluteFill style={{ background: "#FFF8EA", opacity: interpolate(frame, [0, 6], [0.9, 0], clamp) }} />;
  }
  return null;
};

export type SceneShellProps = {
  id: SceneId;
  /** Include the (trimmed) music bed — used when previewing a scene on its own. */
  withMusic?: boolean;
};

/** One scene with its persistent layers: warm background, content, cut effects, VO and SFX. */
export const SceneShell: React.FC<SceneShellProps> = ({ id, withMusic = false }) => {
  const frame = useCurrentFrame();
  const scene = getScene(id);
  const abs = frame + scene.start_frame;
  const Custom = SCENES[id];
  const variant = scene.reel?.layout === "main" ? "reel" : "hero";

  return (
    <AbsoluteFill>
      <WarmBackground absFrame={abs} variant={variant} />
      <AbsoluteFill style={enterStyle(scene.transition_in, frame)}>{Custom ? <Custom /> : <ReelScene id={id} absFrame={abs} />}</AbsoluteFill>
      <CutLayer kind={scene.transition_in} frame={frame} />

      {scene.vo ? (
        <Sequence from={scene.vo.offset_frames} name={`VO ${id}`} layout="none">
          <Audio src={staticFile(scene.vo.file)} volume={VO_VOLUME} />
        </Sequence>
      ) : null}
      {scene.sfx_cues.map((c, i) => (
        <Sequence key={`${c.file}-${i}`} from={c.offset} name={`SFX ${c.file.split("/").pop()}`} layout="none">
          <Audio src={staticFile(c.file)} volume={c.volume ?? SFX_VOLUME[c.file] ?? 0.3} />
        </Sequence>
      ))}
      {withMusic && music.file ? (
        <Audio src={staticFile(music.file)} trimBefore={scene.start_frame} volume={(f) => musicVolumeAt(f + scene.start_frame)} name="Music (preview)" />
      ) : null}
    </AbsoluteFill>
  );
};
