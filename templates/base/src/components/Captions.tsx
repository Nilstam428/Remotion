import React from "react";
import { interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { getScene, getVo, type SceneId } from "../data/plan";
import { layout } from "../layout";
import { clamp } from "./animation";
import { colors, fonts, glow } from "./tokens";

interface Page {
  words: { text: string; frame: number; end: number }[];
  start: number;
  end: number;
}

/** Caption pages from VO word timings: break after punctuation or every `layout.captionMaxWords` words. */
const buildPages = (id: SceneId, fps: number): Page[] => {
  const scene = getScene(id);
  const vo = getVo(id);
  if (!scene.vo || !vo || scene.captions.mode === "off") return [];
  const offset = scene.vo.offset_frames;
  const [hideA = -1, hideB = -1] = scene.captions.mode === "partial" ? scene.captions.hide_words : [];
  const pages: Page[] = [];
  let cur: Page["words"] = [];
  const flush = () => {
    if (cur.length) pages.push({ words: cur, start: cur[0]!.frame, end: 0 });
    cur = [];
  };
  vo.words.forEach((w, i) => {
    if (i >= hideA && i <= hideB) {
      flush();
      return;
    }
    cur.push({ text: w.text, frame: offset + Math.round(w.start * fps), end: offset + Math.round(w.end * fps) });
    if (/[.,:?!]$/.test(w.text) || cur.length >= layout.captionMaxWords) flush();
  });
  flush();
  pages.forEach((p, i) => {
    const own = p.words[p.words.length - 1]!.end + 8;
    const next = pages[i + 1];
    p.end = next ? Math.min(next.start, own) : own;
  });
  return pages;
};

/** Word-synced kinetic captions (active word in neon cyan). Renders nothing for scenes without VO. */
export const Captions: React.FC<{ id: SceneId }> = ({ id }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const pages = React.useMemo(() => buildPages(id, fps), [id, fps]);
  const page = pages.find((p) => frame >= p.start && frame < p.end);
  if (!page) return null;
  const pop = spring({ frame: frame - page.start, fps, config: { damping: 14, mass: 0.4, stiffness: 220 } });
  let active = -1;
  page.words.forEach((w, i) => {
    if (frame >= w.frame) active = i;
  });
  return (
    <div
      style={{
        position: "absolute",
        left: layout.left + 20,
        width: layout.right - layout.left - 40,
        top: layout.captionTop,
        height: layout.captionBottom - layout.captionTop,
        display: "flex",
        flexWrap: "wrap",
        justifyContent: "center",
        alignContent: "center",
        gap: "6px 20px",
        scale: interpolate(pop, [0, 1], [0.88, 1]),
        opacity: interpolate(frame - page.start, [0, 2], [0, 1], clamp),
      }}
    >
      {page.words.map((w, i) => {
        const isActive = i === active;
        return (
          <span
            key={`${w.text}-${i}`}
            style={{
              fontFamily: fonts.ui,
              fontWeight: 700,
              fontSize: layout.captionFontSize,
              lineHeight: 1.12,
              textTransform: "uppercase",
              letterSpacing: 0.5,
              color: isActive ? colors.cyan : colors.white,
              opacity: i <= active ? 1 : 0.45,
              textShadow: isActive ? `${glow(colors.cyan, 0.6)}, 0 4px 14px rgba(0,0,0,0.9)` : "0 4px 14px rgba(0,0,0,0.95), 0 0 2px rgba(0,0,0,1)",
              WebkitTextStroke: "1.5px rgba(0,0,0,0.55)",
              scale: isActive ? 1.06 : 1,
              display: "inline-block",
            }}
          >
            {w.text}
          </span>
        );
      })}
    </div>
  );
};
