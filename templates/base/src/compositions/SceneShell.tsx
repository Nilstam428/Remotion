import React from "react";
import { AbsoluteFill, Sequence, staticFile, useCurrentFrame } from "remotion";
import { Audio } from "@remotion/media";
import { getScene, voIntervals, type SceneId } from "../data/plan";
import { music } from "../data/music";
import { SCENES } from "../scenes";
import { NeonBackground } from "../components/NeonBackground";
import { FilmOverlay } from "../components/FilmOverlay";
import { CutOverlay, glitchStyle } from "../components/CutFx";
import { Captions } from "../components/Captions";
import { DEFAULT_DUCKING, SFX_VOLUME, VO_VOLUME, buildDuckingCurve } from "../components/audioMix";
import { videoConfig } from "../videoConfig";

let duckCache: Float32Array | null = null;
/** Per-frame music volume (ducked under narration). */
export const musicVolumeAt = (absFrame: number): number => {
  duckCache ??= buildDuckingCurve(videoConfig.durationInFrames, voIntervals, { ...DEFAULT_DUCKING, dropFrame: music.dropFrame });
  return duckCache[Math.min(Math.max(absFrame, 0), duckCache.length - 1)]!;
};

export type SceneShellProps = {
  id: SceneId;
  /** Include the (trimmed) music bed — used when previewing a scene on its own. */
  withMusic?: boolean;
};

/** One scene with its persistent layers: background, glitch-cut, captions, overlays, VO and SFX. */
export const SceneShell: React.FC<SceneShellProps> = ({ id, withMusic = false }) => {
  const frame = useCurrentFrame();
  const scene = getScene(id);
  const abs = frame + scene.start_frame;
  const Scene = SCENES[id];
  if (!Scene) throw new Error(`Scene ${id} is in scene-plan.json but not registered in src/scenes/index.ts`);
  const glitch = scene.transition_in === "cut_glitch" ? glitchStyle(frame, 0, id) : {};

  return (
    <AbsoluteFill>
      <NeonBackground absFrame={abs} intensity={scene.bg_intensity} accent={scene.accent} pulseRanges={music.pulseRanges} beatFrames={videoConfig.beatFrames} />
      <AbsoluteFill style={glitch}>
        <Scene />
      </AbsoluteFill>
      <Captions id={id} />
      <CutOverlay kind={scene.transition_in} frame={frame} seed={id} />
      <FilmOverlay absFrame={abs} />

      {scene.vo ? (
        <Sequence from={scene.vo.offset_frames} name={`VO ${id}`} layout="none">
          <Audio src={staticFile(scene.vo.file)} volume={VO_VOLUME} />
        </Sequence>
      ) : null}
      {scene.sfx_cues.map((c, i) => (
        <Sequence key={`${c.file}-${i}`} from={c.offset} name={`SFX ${c.file.split("/").pop()}`} layout="none">
          <Audio src={staticFile(c.file)} volume={SFX_VOLUME[c.file] ?? 0.35} />
        </Sequence>
      ))}
      {withMusic && music.file ? (
        <Audio src={staticFile(music.file)} trimBefore={scene.start_frame} volume={(f) => musicVolumeAt(f + scene.start_frame)} name="Music (preview)" />
      ) : null}
    </AbsoluteFill>
  );
};
