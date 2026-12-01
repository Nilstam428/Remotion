// Layout safe zones for this template preset (16:9 landscape default).
// Presets override this file (e.g. social-media → 9:16 values clear of TikTok/Shorts UI).
export const layout = {
  /** Key text horizontal bounds. */
  left: 160,
  right: 1760,
  /** Top safe line for titles. */
  top: 110,
  /** Caption band (word-synced captions are vertically centred inside it). */
  captionTop: 850,
  captionBottom: 1000,
  captionFontSize: 54,
  captionMaxWords: 6,
  /** Nothing important below this line (platform UI / title safe). */
  platformUiTop: 1030,
} as const;
