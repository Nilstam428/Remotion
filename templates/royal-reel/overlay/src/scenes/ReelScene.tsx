import React from "react";
import { AbsoluteFill } from "remotion";
import { getScene, type SceneId } from "../data/plan";
import { CaptionBox, ChapterBar, ContentCircle, ContentPanel, HookText, IntroCard, LogoBadge, OutroCard, Presenter } from "../components/Royal";

/**
 * Generic royal-reel scene, rendered entirely from the scene's `reel` block in scene-plan.json.
 *   intro → logo + question         main → hook · logo · round content · chapter bar · caption · presenter
 *   outro → logo + brand details
 * For a one-off custom scene, write a component and register it in scenes/index.ts instead.
 */
export const ReelScene: React.FC<{ id: SceneId; absFrame: number }> = ({ id, absFrame }) => {
  const scene = getScene(id);
  const reel = scene.reel;
  if (!reel) throw new Error(`${id}: no reel block in scene-plan.json (and no custom component registered)`);

  if (reel.layout === "intro") {
    return (
      <AbsoluteFill>
        <IntroCard id={id} question={reel.question ?? scene.on_screen_text} />
        <CaptionBox id={id} highlight={reel.highlight_words} top={1470} />
      </AbsoluteFill>
    );
  }
  if (reel.layout === "outro") {
    return (
      <AbsoluteFill>
        <OutroCard heading={reel.outro_heading} />
        <CaptionBox id={id} highlight={reel.highlight_words} top={1560} />
      </AbsoluteFill>
    );
  }
  return (
    <AbsoluteFill>
      {reel.presenter && reel.visual_mode !== "cinematic" ? <Presenter src={reel.presenter.src} side={reel.presenter.side} enter={reel.presenter.enter_frame} /> : null}
      {reel.content ? (!reel.visual_mode || reel.visual_mode === "circle"
        ? <ContentCircle id={id} content={reel.content} />
        : <ContentPanel id={id} content={reel.content} mode={reel.visual_mode} />) : null}
      {reel.hook ? <HookText text={reel.hook} /> : null}
      <LogoBadge />
      <ChapterBar absFrame={absFrame} />
      <CaptionBox id={id} highlight={reel.highlight_words} />
    </AbsoluteFill>
  );
};
