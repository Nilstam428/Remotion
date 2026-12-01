import type React from "react";

/**
 * Optional custom scene registry: scene_id → component.
 * Scenes with a `reel` block in scene-plan.json render through ReelScene automatically,
 * so only list scenes here that need hand-written visuals.
 */
export const SCENES: Record<string, React.FC> = {};
