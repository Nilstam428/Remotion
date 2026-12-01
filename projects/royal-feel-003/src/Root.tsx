import React from "react";
import { Composition, Folder } from "remotion";
import { MainComposition } from "./compositions/MainComposition";
import { SceneShell } from "./compositions/SceneShell";
import { plan } from "./data/plan";
import { ensureFonts } from "./components/fonts";
import { videoConfig } from "./videoConfig";

ensureFonts();

export const RemotionRoot: React.FC = () => (
  <>
    <Composition
      id="MainComposition"
      component={MainComposition}
      width={videoConfig.width}
      height={videoConfig.height}
      fps={videoConfig.fps}
      durationInFrames={videoConfig.durationInFrames}
    />
    <Folder name="Scenes">
      {plan.map((s) => (
        <Composition
          key={s.scene_id}
          id={s.scene_id}
          component={SceneShell}
          width={videoConfig.width}
          height={videoConfig.height}
          fps={videoConfig.fps}
          durationInFrames={s.duration_in_frames}
          defaultProps={{ id: s.scene_id, withMusic: true }}
        />
      ))}
    </Folder>
  </>
);
