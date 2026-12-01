// Layout zones — royal-reel 9:16 (1080×1920), from the hand-drawn schema:
//   hook text (top-left) · logo (top-right) · round content (centre) · progress bar · caption box · presenter (bottom)
// Key text stays clear of the Reels/Shorts right action rail and bottom handle area.
export const layout = {
  left: 80,
  right: 1000,
  top: 140,
  /** Hook headline block (top-left). */
  hookTop: 150,
  /** Must stay left of the logo (1080 - logoRight - logoWidth = 780) with room for italic overhang. */
  hookWidth: 640,
  hookFontSize: 76,
  /** Logo badge (top-right). */
  logoTop: 120,
  logoRight: 70,
  logoWidth: 230,
  /** Round content window. */
  contentCenterY: 760,
  contentSize: 640,
  /** Chapter progress bar. */
  progressTop: 1135,
  /** Caption box (word-by-word). */
  captionTop: 1195,
  captionBottom: 1335,
  captionFontSize: 60,
  captionMaxWords: 3,
  /** Presenter sprite sits on the bottom edge. */
  presenterHeight: 600,
  platformUiTop: 1600,
} as const;
