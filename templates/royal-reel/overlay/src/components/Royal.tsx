// royal-reel building blocks. Everything is frame-driven (no CSS animations) and data-driven from
// scene-plan.json `reel` blocks + src/brand.ts.
import React from "react";
import { AbsoluteFill, Easing, Img, interpolate, random, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { brand, type BrandDetail } from "../brand";
import { layout } from "../layout";
import { getScene, getVo, plan, tryWordFrame, type ContentItem, type ReelContent, type SceneId } from "../data/plan";
import { clamp } from "./animation";
import { alpha, colors, fonts, gradients, softShadow, springs } from "./tokens";

const src = (p: string) => (p.startsWith("http") ? p : staticFile(p));
const easeOut = Easing.bezier(0.16, 1, 0.3, 1);

/* ------------------------------------------------------------------ background */

/**
 * Warm cream→brown gradient with slow drifting light and floating gold dust.
 * Performance: only transform/opacity change per frame (GPU-composited) — no filters, no box-shadows,
 * no SVG noise. Heavy per-frame effects here make Studio playback crawl.
 */
export const WarmBackground: React.FC<{ absFrame: number; variant?: "reel" | "hero" }> = ({ absFrame, variant = "reel" }) => {
  const { width, height } = useVideoConfig();
  const drift = Math.sin(absFrame / 90) * 60;
  const dust = Array.from({ length: 14 }, (_, i) => {
    const x = random(`dx${i}`) * width;
    const speed = 0.25 + random(`ds${i}`) * 0.6;
    const y = height - ((absFrame * speed + random(`dy${i}`) * height) % (height + 40));
    const r = 8 + random(`dr${i}`) * 14;
    const tw = 0.35 + 0.45 * Math.abs(Math.sin(absFrame / (18 + i) + i));
    return { x: x + Math.sin(absFrame / 40 + i) * 14, y, r, o: tw };
  });
  return (
    <AbsoluteFill style={{ background: variant === "hero" ? gradients.hero : gradients.reel, overflow: "hidden" }}>
      <div
        style={{
          position: "absolute",
          width: width * 1.2,
          height: width * 1.2,
          left: -width * 0.1,
          top: height * 0.12,
          transform: `translateX(${drift}px)`,
          background: `radial-gradient(circle, ${alpha("#FFF6E2", 0.75)} 0%, transparent 62%)`,
        }}
      />
      <div
        style={{
          position: "absolute",
          width: width,
          height: width,
          right: -width * 0.45,
          bottom: -width * 0.2,
          transform: `translateX(${-drift}px)`,
          background: `radial-gradient(circle, ${alpha(colors.gold, 0.35)} 0%, transparent 65%)`,
        }}
      />
      {dust.map((d, i) => (
        <div
          key={i}
          style={{
            position: "absolute",
            left: 0,
            top: 0,
            width: d.r,
            height: d.r,
            transform: `translate(${d.x}px, ${d.y}px)`,
            // soft glowing dot drawn by the gradient itself (cheaper than box-shadow)
            background: `radial-gradient(circle, ${colors.goldLight} 0%, ${alpha(colors.goldLight, 0.5)} 25%, transparent 70%)`,
            opacity: d.o,
          }}
        />
      ))}
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------------------ text */

/** Splits "Ghar naya, look *purana?*" into [{text, accent}] word tokens. */
export const parseAccent = (s: string): { text: string; accent: boolean }[] => {
  const out: { text: string; accent: boolean }[] = [];
  s.split(/(\*[^*]+\*)/g).forEach((part) => {
    if (!part) return;
    const accent = part.startsWith("*") && part.endsWith("*");
    part
      .replace(/^\*|\*$/g, "")
      .split(/\s+/)
      .filter(Boolean)
      .forEach((w) => out.push({ text: w, accent }));
  });
  return out;
};

/** Serif headline; *accent* words in gold bold-italic. Words rise in one after another from `at`. */
export const AccentText: React.FC<{
  text: string;
  at?: number;
  size: number;
  stagger?: number;
  color?: string;
  accentColor?: string;
  align?: "left" | "center";
  /** Per-word explicit entry frames (e.g. synced to VO words). */
  wordFrames?: (number | null)[];
  style?: React.CSSProperties;
}> = ({ text, at = 0, size, stagger = 4, color = colors.espresso, accentColor = colors.goldDeep, align = "left", wordFrames, style }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const words = parseAccent(text);
  return (
    <div
      style={{
        display: "flex",
        flexWrap: "wrap",
        justifyContent: align === "center" ? "center" : "flex-start",
        columnGap: size * 0.26,
        rowGap: size * 0.02,
        lineHeight: 1.08,
        ...style,
      }}
    >
      {words.map((w, i) => {
        const start = wordFrames?.[i] ?? at + i * stagger;
        const s = spring({ frame: frame - start, fps, config: springs.royal });
        return (
          <span
            key={`${w.text}-${i}`}
            style={{
              display: "inline-block",
              fontFamily: fonts.serif,
              fontWeight: 700,
              fontStyle: w.accent ? "italic" : "normal",
              fontSize: size,
              color: w.accent ? accentColor : color,
              backgroundImage: w.accent ? gradients.gold : undefined,
              backgroundClip: w.accent ? "text" : undefined,
              WebkitBackgroundClip: w.accent ? "text" : undefined,
              WebkitTextFillColor: w.accent ? "transparent" : undefined,
              // italic overhang would be clipped by background-clip:text — pad it and pull it back
              padding: w.accent ? "0.04em 0.14em" : undefined,
              margin: w.accent ? "-0.04em -0.14em" : undefined,
              fontVariantNumeric: "lining-nums",
              opacity: interpolate(s, [0, 0.4], [0, 1], clamp),
              translate: `0px ${interpolate(s, [0, 1], [size * 0.45, 0])}px`,
              filter: s < 0.96 ? `blur(${interpolate(s, [0, 1], [8, 0], clamp)}px)` : undefined,
              textShadow: w.accent ? undefined : "0 2px 10px rgba(255,248,235,0.6)",
            }}
          >
            {w.text}
          </span>
        );
      })}
    </div>
  );
};

/** Top-left hook headline (schema: "Hook text"). */
export const HookText: React.FC<{ text: string }> = ({ text }) => (
  <div style={{ position: "absolute", left: layout.left, top: layout.hookTop, width: layout.hookWidth }}>
    <AccentText text={text} at={4} size={layout.hookFontSize} />
  </div>
);

/** Small uppercase label. */
export const Label: React.FC<{ children: React.ReactNode; color?: string; size?: number; style?: React.CSSProperties }> = ({ children, color = colors.brown, size = 26, style }) => (
  <div style={{ fontFamily: fonts.ui, fontWeight: 600, fontSize: size, letterSpacing: size * 0.18, textTransform: "uppercase", color, ...style }}>{children}</div>
);

/* ------------------------------------------------------------------ logo */

/** Top-right logo badge (schema: "logo"). */
export const LogoBadge: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = spring({ frame: frame - 2, fps, config: springs.smooth });
  return (
    <Img
      src={src(brand.logo)}
      style={{
        position: "absolute",
        top: layout.logoTop,
        right: layout.logoRight,
        width: layout.logoWidth,
        opacity: s,
        scale: interpolate(s, [0, 1], [0.85, 1]),
      }}
    />
  );
};

/** Diagonal light sweep across an element (for logos / gold accents). */
const Shimmer: React.FC<{ at: number; dur?: number }> = ({ at, dur = 26 }) => {
  const frame = useCurrentFrame();
  const p = interpolate(frame, [at, at + dur], [-0.4, 1.4], { ...clamp, easing: Easing.inOut(Easing.quad) });
  if (frame < at || frame > at + dur) return null;
  return (
    <AbsoluteFill
      style={{
        background: `linear-gradient(110deg, transparent ${p * 100 - 12}%, rgba(255,250,230,0.85) ${p * 100}%, transparent ${p * 100 + 12}%)`,
        mixBlendMode: "overlay",
        pointerEvents: "none",
      }}
    />
  );
};

/* ------------------------------------------------------------------ content window */

/** Evenly spaced fallback frames for items without at_word. */
const itemFrames = (id: SceneId, items: ContentItem[], start = 10): number[] => {
  const scene = getScene(id);
  const span = Math.max(1, scene.duration_in_frames - start - 20);
  return items.map((it, i) => (it.at_word !== undefined ? tryWordFrame(id, it.at_word) : null) ?? start + Math.round((span * i) / items.length));
};

/** Whole image (phone mockup, icon, UI card) floating on a cream disc — nothing gets cropped by the circle. */
const ContainedImage: React.FC<{ file: string; size: number; frame: number; enter?: number }> = ({ file, size, frame, enter = 1 }) => (
  <AbsoluteFill style={{ background: "radial-gradient(circle at 50% 40%, #FFFBF3 0%, #F1E3CC 70%, #E2CBA6 100%)", justifyContent: "center", alignItems: "center" }}>
    <Img
      src={src(file)}
      style={{
        // fixed box + contain: small or wide images scale UP to fill the space instead of staying tiny.
        // 0.80 × 0.60 of the circle: wide cards get far more room than a square box, and an image fitted
        // inside keeps its corners within the circle (half-diagonal stays under 0.5 × size).
        width: size * 0.8,
        height: size * 0.6,
        objectFit: "contain",
        scale: interpolate(enter, [0, 1], [0.85, 1]) * (1 + interpolate(frame, [0, 200], [0, 0.03], clamp)),
        // sits slightly high so the label pill at the bottom of the circle does not cover it
        translate: `0px ${-size * 0.05 + Math.sin(frame / 30) * 4}px`,
      }}
    />
  </AbsoluteFill>
);

const ContentInner: React.FC<{ id: SceneId; content: ReelContent; size: number }> = ({ id, content, size }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const fill: React.CSSProperties = { position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover" };

  if (content.type === "image") {
    if (content.fit === "contain") return <ContainedImage file={content.src} size={size} frame={frame} />;
    const z = content.zoom ?? 1.12;
    const t = interpolate(frame, [0, 200], [0, 1], clamp);
    const pan = content.pan ?? "none";
    const d = 30 * t;
    const tr = pan === "left" ? `${-d}px 0px` : pan === "right" ? `${d}px 0px` : pan === "up" ? `0px ${-d}px` : pan === "down" ? `0px ${d}px` : "0px 0px";
    return <Img src={src(content.src)} style={{ ...fill, scale: z + 0.05 * t, translate: tr }} />;
  }
  if (content.type === "logo") {
    return (
      <AbsoluteFill style={{ background: gradients.hero, justifyContent: "center", alignItems: "center" }}>
        <Img src={src(brand.logo)} style={{ width: size * 0.7 }} />
        <Shimmer at={12} />
      </AbsoluteFill>
    );
  }
  if (content.type === "carousel") {
    const frames = itemFrames(id, content.items);
    // the first card is always on screen as the scene opens — the round window is never empty
    if (frames.length) frames[0] = Math.min(frames[0]!, 8);
    let cur = 0;
    frames.forEach((f, i) => {
      if (frame >= f) cur = i;
    });
    return (
      <AbsoluteFill style={{ background: content.background ? undefined : colors.creamDeep }}>
        {content.background ? <Img src={src(content.background)} style={fill} /> : null}
        {content.background ? <AbsoluteFill style={{ background: "rgba(30,18,10,0.25)" }} /> : null}
        {content.items.map((it, i) => {
          const s = spring({ frame: frame - frames[i]!, fps, config: springs.royal });
          const next = frames[i + 1];
          const out = next !== undefined ? interpolate(frame, [next, next + 8], [1, 0], clamp) : 1;
          if (frame < frames[i]! || (i !== cur && out <= 0)) return null;
          return (
            <AbsoluteFill key={i} style={{ opacity: Math.min(s * 1.6, 1) * out }}>
              {it.fit === "contain" ? (
                <ContainedImage file={it.src} size={size} frame={frame - frames[i]!} enter={s} />
              ) : (
                <Img src={src(it.src)} style={{ ...fill, scale: interpolate(s, [0, 1], [1.25, 1.04]) }} />
              )}
              {/* only the current card shows its label — avoids two pills overlapping during the crossfade */}
              {it.label && i === cur ? (
                <div style={{ position: "absolute", bottom: size * 0.12, width: "100%", display: "flex", justifyContent: "center" }}>
                  <div
                    style={{
                      fontFamily: fonts.ui,
                      fontWeight: 700,
                      fontSize: size * 0.06,
                      letterSpacing: 3,
                      textTransform: "uppercase",
                      color: colors.white,
                      background: alpha(colors.espresso, 0.72),
                      border: `2px solid ${alpha(colors.goldLight, 0.8)}`,
                      padding: "10px 30px",
                      borderRadius: 999,
                      translate: `0px ${interpolate(s, [0, 1], [30, 0])}px`,
                    }}
                  >
                    {it.label}
                  </div>
                </div>
              ) : null}
            </AbsoluteFill>
          );
        })}
      </AbsoluteFill>
    );
  }
  // badges
  const frames = itemFrames(id, content.items, 6);
  const warn = content.tone === "warning";
  // inscribed square of the circle is 0.707·size — keep the grid inside it so nothing is clipped
  const cell = size * 0.29;
  const gap = size * 0.04;
  return (
    <AbsoluteFill style={{ background: colors.cream }}>
      {content.background ? <Img src={src(content.background)} style={fill} /> : null}
      {content.background ? <AbsoluteFill style={{ background: warn ? "rgba(40,22,14,0.5)" : "rgba(40,26,14,0.32)" }} /> : null}
      <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
        <div style={{ width: cell * 2 + gap, display: "flex", flexWrap: "wrap", justifyContent: "center", gap }}>
          {content.items.map((it, i) => {
            const s = spring({ frame: frame - frames[i]!, fps, config: springs.bouncy });
            const stamp = spring({ frame: frame - frames[i]! - 7, fps, config: springs.slam });
            return (
              <div key={i} style={{ position: "relative", width: cell, height: cell, opacity: frame >= frames[i]! ? 1 : 0, scale: interpolate(s, [0, 1], [0.3, 1]) }}>
                <Img src={src(it.src)} style={{ width: "100%", height: "100%", objectFit: "contain" }} />
                {warn ? (
                  <div
                    style={{
                      position: "absolute",
                      inset: 0,
                      display: "flex",
                      justifyContent: "center",
                      alignItems: "center",
                      fontFamily: fonts.ui,
                      fontWeight: 800,
                      fontSize: cell * 0.7,
                      color: colors.alert,
                      opacity: frame >= frames[i]! + 7 ? 0.92 : 0,
                      scale: interpolate(stamp, [0, 1], [2, 1]),
                      textShadow: "0 4px 12px rgba(0,0,0,0.4)",
                    }}
                  >
                    ✕
                  </div>
                ) : null}
              </div>
            );
          })}
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

/** Round content window with a drawn gold ring (schema: "content" circle). */
export const ContentCircle: React.FC<{ id: SceneId; content: ReelContent; size?: number; centerY?: number }> = ({ id, content, size = layout.contentSize, centerY = layout.contentCenterY }) => {
  const frame = useCurrentFrame();
  const { fps, width } = useVideoConfig();
  const s = spring({ frame, fps, config: springs.royal });
  const ring = interpolate(frame, [0, 22], [0, 1], { ...clamp, easing: easeOut });
  const r = size / 2 + 14;
  const circ = 2 * Math.PI * r;
  return (
    <div style={{ position: "absolute", left: width / 2 - size / 2, top: centerY - size / 2, width: size, height: size }}>
      <div
        style={{
          position: "absolute",
          inset: 0,
          borderRadius: "50%",
          overflow: "hidden",
          boxShadow: softShadow,
          scale: interpolate(s, [0, 1], [0.6, 1]),
          opacity: interpolate(s, [0, 0.3], [0, 1], clamp),
          background: colors.creamDeep,
        }}
      >
        <ContentInner id={id} content={content} size={size} />
      </div>
      <svg width={size + 60} height={size + 60} style={{ position: "absolute", left: -30, top: -30, overflow: "visible" }}>
        <defs>
          <linearGradient id={`ring-${id}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#F3DC9C" />
            <stop offset="50%" stopColor={colors.gold} />
            <stop offset="100%" stopColor={colors.goldDeep} />
          </linearGradient>
        </defs>
        <circle
          cx={size / 2 + 30}
          cy={size / 2 + 30}
          r={r}
          fill="none"
          stroke={`url(#ring-${id})`}
          strokeWidth={7}
          strokeDasharray={circ}
          strokeDashoffset={circ * (1 - ring)}
          strokeLinecap="round"
          transform={`rotate(${-90 + frame * 0.4} ${size / 2 + 30} ${size / 2 + 30})`}
        />
        <circle cx={size / 2 + 30} cy={size / 2 + 30} r={r + 18} fill="none" stroke={alpha(colors.gold, 0.35 * ring)} strokeWidth={2} strokeDasharray="2 14" />
      </svg>
    </div>
  );
};

/** Opt-in alternatives to ContentCircle. Legacy circle is intentionally unchanged. */
export const ContentPanel: React.FC<{ id: SceneId; content: ReelContent; mode: "editorial" | "comparison" | "cinematic" | "ui" }> = ({ id, content, mode }) => {
  const frame = useCurrentFrame();
  const { width, fps } = useVideoConfig();
  const s = spring({ frame, fps, config: springs.smooth });
  if (mode === "cinematic" && content.type === "image") {
    return <AbsoluteFill style={{ overflow: "hidden" }}>
      <Img src={src(content.src)} style={{ width: "100%", height: "100%", objectFit: content.fit ?? "cover", scale: 1 + interpolate(frame, [0, 200], [0, 0.035], clamp) }} />
      <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(248,241,231,0.97) 4%, rgba(248,241,231,0.88) 17%, transparent 33%, transparent 49%, rgba(248,241,231,0.92) 70%, rgba(248,241,231,0.97) 100%)" }} />
    </AbsoluteFill>;
  }
  const panelWidth = Math.min(width - 160, 920);
  const panelHeight = 660;
  return <div style={{ position: "absolute", left: (width - panelWidth) / 2, top: layout.contentCenterY - panelHeight / 2, width: panelWidth, height: panelHeight, overflow: "hidden", borderRadius: 22, background: colors.creamDeep, boxShadow: softShadow, opacity: interpolate(s, [0, 0.4], [0, 1], clamp) }}>
    {mode === "comparison" && content.type === "carousel" && content.items.length === 2 ? (
      <AbsoluteFill style={{ display: "flex", flexDirection: "row", gap: 8, padding: 8 }}>
        {content.items.map((it, i) => <div key={i} style={{ flex: 1, minWidth: 0, position: "relative", overflow: "hidden", background: colors.cream }}>
          <Img src={src(it.src)} style={{ width: "100%", height: "100%", objectFit: it.fit ?? "cover" }} />
          {it.label ? <div style={{ position: "absolute", bottom: 0, left: 0, right: 0, background: alpha(colors.espresso, 0.83), color: colors.white, fontFamily: fonts.ui, fontSize: 30, fontWeight: 700, textAlign: "center", padding: 18 }}>{it.label}</div> : null}
        </div>)}
      </AbsoluteFill>
    ) : mode === "ui" && content.type === "image" ? (
      <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", padding: 24 }}>
        <Img src={src(content.src)} style={{ width: "100%", height: "100%", objectFit: "contain" }} />
      </AbsoluteFill>
    ) : <ContentInner id={id} content={content} size={Math.min(panelWidth, panelHeight)} />}
  </div>;
};

/* ------------------------------------------------------------------ progress bar */

/** Absolute frame span of every scene in a chapter. */
const chapterSpan = (chapter: string): [number, number] | null => {
  const scenes = plan.filter((p) => p.reel?.chapter === chapter);
  if (!scenes.length) return null;
  const a = Math.min(...scenes.map((s) => s.start_frame));
  const b = Math.max(...scenes.map((s) => s.start_frame + s.duration_in_frames));
  return [a, b];
};

/** Segmented chapter progress bar with labels (schema: "progress bar"). */
export const ChapterBar: React.FC<{ absFrame: number }> = ({ absFrame }) => {
  const frame = useCurrentFrame();
  const { width } = useVideoConfig();
  const chapters = brand.chapters;
  const gap = 14;
  const w = layout.right - layout.left;
  const seg = (w - gap * (chapters.length - 1)) / chapters.length;
  const appear = interpolate(frame, [0, 10], [0, 1], clamp);
  return (
    <div style={{ position: "absolute", left: (width - w) / 2, top: layout.progressTop, width: w, display: "flex", gap, opacity: appear }}>
      {chapters.map((c) => {
        const span = chapterSpan(c);
        const p = span ? interpolate(absFrame, span, [0, 1], clamp) : 0;
        const active = span ? absFrame >= span[0] && absFrame < span[1] : false;
        return (
          <div key={c} style={{ width: seg, display: "flex", flexDirection: "column", gap: 10 }}>
            <div style={{ height: 8, borderRadius: 4, background: alpha(colors.espresso, 0.18), overflow: "hidden" }}>
              <div style={{ width: `${p * 100}%`, height: "100%", background: gradients.gold, borderRadius: 4 }} />
            </div>
            <div
              style={{
                fontFamily: fonts.ui,
                fontWeight: active ? 800 : 600,
                fontSize: 21,
                letterSpacing: 2.5,
                textAlign: "center",
                color: active ? colors.goldDeep : alpha(colors.brown, 0.6),
              }}
            >
              {c}
            </div>
          </div>
        );
      })}
    </div>
  );
};

/* ------------------------------------------------------------------ captions */

interface CapWord {
  text: string;
  frame: number;
  end: number;
  index: number;
}

const buildPages = (id: SceneId, fps: number): CapWord[][] => {
  const scene = getScene(id);
  const vo = getVo(id);
  if (!scene.vo || !vo || scene.captions.mode === "off") return [];
  const [hideA = -1, hideB = -1] = scene.captions.mode === "partial" ? scene.captions.hide_words : [];
  const pages: CapWord[][] = [];
  let cur: CapWord[] = [];
  const flush = () => {
    if (cur.length) pages.push(cur);
    cur = [];
  };
  vo.words.forEach((w, i) => {
    if (i >= hideA && i <= hideB) return flush();
    cur.push({ text: w.text, frame: scene.vo!.offset_frames + Math.round(w.start * fps), end: scene.vo!.offset_frames + Math.round(w.end * fps), index: i });
    if (/[.,:?!…]$/.test(w.text) || cur.length >= layout.captionMaxWords) flush();
  });
  flush();
  return pages;
};

/** Word-by-word caption box: words appear exactly as they are spoken; highlight words glow gold. */
export const CaptionBox: React.FC<{ id: SceneId; highlight?: number[]; top?: number }> = ({ id, highlight = [], top = layout.captionTop }) => {
  const frame = useCurrentFrame();
  const { fps, width } = useVideoConfig();
  const pages = React.useMemo(() => buildPages(id, fps), [id, fps]);
  const idx = pages.findIndex((p, i) => frame >= p[0]!.frame && (i + 1 >= pages.length || frame < pages[i + 1]![0]!.frame));
  const page = pages[idx];
  if (!page) return null;
  const last = page[page.length - 1]!;
  const isLastPage = idx === pages.length - 1;
  if (isLastPage && frame > last.end + 12) return null;
  const boxIn = spring({ frame: frame - page[0]!.frame, fps, config: { damping: 16, mass: 0.4, stiffness: 240 } });
  return (
    <div
      style={{
        position: "absolute",
        left: 0,
        width,
        top,
        height: layout.captionBottom - layout.captionTop,
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
      }}
    >
      <div
        style={{
          display: "flex",
          gap: 18,
          padding: "18px 40px",
          borderRadius: 26,
          background: alpha(colors.espresso, 0.82),
          border: `2px solid ${alpha(colors.goldLight, 0.55)}`,
          boxShadow: "0 12px 30px rgba(46,28,16,0.35)",
          scale: interpolate(boxIn, [0, 1], [0.9, 1]),
          maxWidth: layout.right - layout.left,
        }}
      >
        {page.map((w) => {
          if (frame < w.frame) return null;
          const pop = spring({ frame: frame - w.frame, fps, config: { damping: 12, mass: 0.35, stiffness: 260 } });
          const hl = highlight.includes(w.index);
          return (
            <span
              key={w.index}
              style={{
                display: "inline-block",
                fontFamily: fonts.ui,
                fontWeight: 800,
                fontSize: layout.captionFontSize,
                lineHeight: 1.1,
                color: hl ? colors.goldLight : colors.white,
                scale: interpolate(pop, [0, 1], [0.6, 1]),
                translate: `0px ${interpolate(pop, [0, 1], [14, 0])}px`,
                textShadow: hl ? `0 0 18px ${alpha(colors.gold, 0.7)}` : "none",
                whiteSpace: "nowrap",
              }}
            >
              {w.text}
            </span>
          );
        })}
      </div>
    </div>
  );
};

/* ------------------------------------------------------------------ presenter */

/** Illustrated presenter standing on the bottom edge, rising in with a gentle idle sway. */
export const Presenter: React.FC<{ src: string; side?: "left" | "right" | "center"; enter?: number }> = ({ src: file, side = "center", enter = 4 }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const s = spring({ frame: frame - enter, fps, config: springs.royal });
  const h = layout.presenterHeight;
  const sway = Math.sin(frame / 22) * 1.2;
  const bob = Math.sin(frame / 15) * 4;
  const x = side === "left" ? width * 0.27 : side === "right" ? width * 0.73 : width / 2;
  return (
    <Img
      src={src(file)}
      style={{
        position: "absolute",
        height: h,
        left: x,
        top: height - h + interpolate(s, [0, 1], [h * 0.6, 0]) + bob,
        translate: "-50% 0px",
        rotate: `${sway}deg`,
        transformOrigin: "50% 100%",
        opacity: interpolate(s, [0, 0.25], [0, 1], clamp),
      }}
    />
  );
};

/* ------------------------------------------------------------------ intro / outro */

/** Intro screen (schema: logo + "Ask a question"). Question words land on the spoken words. */
export const IntroCard: React.FC<{ id: SceneId; question: string }> = ({ id, question }) => {
  const frame = useCurrentFrame();
  const { fps, width } = useVideoConfig();
  const logo = spring({ frame: frame - 2, fps, config: springs.royal });
  const words = parseAccent(question);
  const vo = getVo(id);
  const wordFrames = words.map((_, i) => (vo && vo.words.length === words.length ? tryWordFrame(id, i) : null));
  return (
    <AbsoluteFill style={{ alignItems: "center" }}>
      <div style={{ position: "absolute", top: 470, width: 620, height: 400, scale: interpolate(logo, [0, 1], [0.7, 1]), opacity: logo }}>
        <Img src={src(brand.logo)} style={{ width: "100%", height: "100%", objectFit: "contain" }} />
        <Shimmer at={18} dur={30} />
      </div>
      <div style={{ position: "absolute", top: 960, width: width - 160 }}>
        <AccentText text={question} size={96} align="center" at={14} stagger={5} wordFrames={wordFrames} color={colors.espresso} />
      </div>
      <div style={{ position: "absolute", top: 1330, opacity: interpolate(frame, [24, 40], [0, 1], clamp) }}>
        <Label color={colors.cream} size={28}>
          {brand.tagline}
        </Label>
      </div>
    </AbsoluteFill>
  );
};

const DetailIcon: React.FC<{ icon: BrandDetail["icon"]; size: number }> = ({ icon, size }) => {
  const c = colors.espresso;
  const p: Record<BrandDetail["icon"], React.ReactNode> = {
    pin: <path d="M12 2a7 7 0 0 0-7 7c0 5 7 13 7 13s7-8 7-13a7 7 0 0 0-7-7zm0 9.5a2.5 2.5 0 1 1 0-5 2.5 2.5 0 0 1 0 5z" fill={c} />,
    phone: <path d="M6.6 10.8a15 15 0 0 0 6.6 6.6l2.2-2.2a1 1 0 0 1 1-.25 11.4 11.4 0 0 0 3.6.57 1 1 0 0 1 1 1V20a1 1 0 0 1-1 1A17 17 0 0 1 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1c0 1.25.2 2.45.57 3.57a1 1 0 0 1-.25 1z" fill={c} />,
    whatsapp: <path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm5.3 14.2c-.2.6-1.3 1.2-1.8 1.2s-1 .3-3.4-.7a11.6 11.6 0 0 1-4.6-4.1c-.4-.6-1-1.6-1-2.8s.7-1.9 1-2.1c.3-.3.6-.3.8-.3h.6c.2 0 .4 0 .6.5l.9 2.1c.1.2.1.4 0 .6l-.4.6-.4.5c-.2.2-.3.4-.1.7a8.5 8.5 0 0 0 1.6 2 7.7 7.7 0 0 0 2.3 1.4c.3.1.5.1.7-.1l.9-1.1c.2-.3.4-.2.7-.1l2 1c.3.1.5.2.5.3.1.2.1.7-.1 1.3z" fill={c} />,
    web: <path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm6.9 6h-3a15.7 15.7 0 0 0-1.4-3.6A8 8 0 0 1 18.9 8zM12 4a14 14 0 0 1 1.9 4h-3.8A14 14 0 0 1 12 4zM4.3 14a8.2 8.2 0 0 1 0-4h3.4a16.5 16.5 0 0 0 0 4zm.8 2h3a15.7 15.7 0 0 0 1.4 3.6A8 8 0 0 1 5.1 16zm3-8h-3a8 8 0 0 1 4.3-3.6A15.7 15.7 0 0 0 8.1 8zM12 20a14 14 0 0 1-1.9-4h3.8A14 14 0 0 1 12 20zm2.3-6H9.7a14.7 14.7 0 0 1 0-4h4.6a14.7 14.7 0 0 1 0 4zm.3 5.6a15.7 15.7 0 0 0 1.4-3.6h3a8 8 0 0 1-4.4 3.6zm1.7-5.6a16.5 16.5 0 0 0 0-4h3.4a8.2 8.2 0 0 1 0 4z" fill={c} />,
    clock: <path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm1 10.4 3.5 2.1-.8 1.3L11 13V7h2z" fill={c} />,
    mail: <path d="M20 4H4a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2zm0 4-8 5-8-5V6l8 5 8-5z" fill={c} />,
  };
  return (
    <svg width={size} height={size} viewBox="0 0 24 24">
      {p[icon]}
    </svg>
  );
};

/** Outro screen (schema: logo + details). */
export const OutroCard: React.FC<{ heading?: string }> = ({ heading }) => {
  const frame = useCurrentFrame();
  const { fps, width } = useVideoConfig();
  const logo = spring({ frame: frame - 2, fps, config: springs.royal });
  const cta = spring({ frame: frame - 34, fps, config: springs.bouncy });
  const pulse = 1 + Math.max(0, Math.sin((frame - 34) / 7)) * 0.035;
  return (
    <AbsoluteFill style={{ alignItems: "center" }}>
      <div style={{ position: "absolute", top: 170, width: 520, height: 336, scale: interpolate(logo, [0, 1], [0.75, 1]), opacity: logo }}>
        <Img src={src(brand.logo)} style={{ width: "100%", height: "100%", objectFit: "contain" }} />
        <Shimmer at={14} />
      </div>
      <div style={{ position: "absolute", top: 560, width: width - 160 }}>
        <AccentText text={heading ?? brand.tagline} size={64} align="center" at={8} stagger={3} />
      </div>
      <div style={{ position: "absolute", top: 760, width: width - 140, display: "flex", flexDirection: "column", gap: 22 }}>
        {brand.details.map((d, i) => {
          const s = spring({ frame: frame - 14 - i * 5, fps, config: springs.royal });
          return (
            <div
              key={d.label}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 28,
                padding: "22px 30px",
                borderRadius: 26,
                background: alpha(colors.white, 0.9),
                border: `2px solid ${alpha(colors.gold, 0.45)}`,
                boxShadow: "0 10px 26px rgba(46,28,16,0.18)",
                opacity: interpolate(s, [0, 0.4], [0, 1], clamp),
                translate: `${interpolate(s, [0, 1], [i % 2 ? 120 : -120, 0])}px 0px`,
              }}
            >
              <div style={{ width: 76, height: 76, borderRadius: 38, background: gradients.gold, display: "flex", justifyContent: "center", alignItems: "center", flexShrink: 0 }}>
                <DetailIcon icon={d.icon} size={42} />
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                <div style={{ fontFamily: fonts.ui, fontWeight: 600, fontSize: 24, letterSpacing: 3, textTransform: "uppercase", color: colors.goldDeep }}>{d.label}</div>
                <div style={{ fontFamily: fonts.ui, fontWeight: 600, fontSize: 36, color: colors.espresso, lineHeight: 1.2 }}>{d.value}</div>
              </div>
            </div>
          );
        })}
      </div>
      <div
        style={{
          position: "absolute",
          top: 1430,
          padding: "28px 56px",
          borderRadius: 999,
          background: gradients.gold,
          boxShadow: "0 14px 34px rgba(120,80,20,0.45)",
          fontFamily: fonts.ui,
          fontWeight: 700,
          fontSize: 38,
          letterSpacing: 2,
          textTransform: "uppercase",
          color: colors.white,
          textShadow: "0 2px 6px rgba(80,50,10,0.5)",
          opacity: frame >= 34 ? 1 : 0,
          scale: interpolate(cta, [0, 1], [0.6, 1]) * pulse,
        }}
      >
        {brand.cta}
      </div>
    </AbsoluteFill>
  );
};
