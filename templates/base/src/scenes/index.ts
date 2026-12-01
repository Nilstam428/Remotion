import type React from "react";
import { SC01Intro } from "./SC01Intro";
import { SC02Outro } from "./SC02Outro";

/** Scene registry: scene_id in scene-plan.json → component. Every plan scene must be registered here. */
export const SCENES: Record<string, React.FC> = {
  SC01: SC01Intro,
  SC02: SC02Outro,
};
