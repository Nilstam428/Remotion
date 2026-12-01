import React from "react";
import { AbsoluteFill, Series, staticFile } from "remotion";
import { Audio } from "@remotion/media";
import { plan } from "../data/plan";
import { music } from "../data/music";
import { colors } from "../components/tokens";
import { SceneShell, musicVolumeAt } from "./SceneShell";

/** Full video: scenes from scene-plan.json in a <Series> (exact frame math), plus the ducked music bed. */
export const MainComposition: React.FC = () => (
  <AbsoluteFill style={{ backgroundColor: colors.void }}>
    <Series>
      {plan.map((s) => (
        <Series.Sequence key={s.scene_id} durationInFrames={s.duration_in_frames} name={s.scene_id}>
          <SceneShell id={s.scene_id} />
        </Series.Sequence>
      ))}
    </Series>
    {music.file ? <Audio src={staticFile(music.file)} volume={(f) => musicVolumeAt(f)} name="Music" /> : null}
  </AbsoluteFill>
);
