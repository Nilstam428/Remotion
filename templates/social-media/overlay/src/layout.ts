// Layout safe zones — 9:16 vertical (1080×1920). Keeps key content clear of TikTok/Shorts/Reels UI:
// right action rail (~140 px) and bottom caption/handle area (~320 px). Validated on project-001.
export const layout = {
  left: 90,
  right: 940,
  top: 150,
  captionTop: 1270,
  captionBottom: 1500,
  captionFontSize: 64,
  captionMaxWords: 4,
  platformUiTop: 1600,
} as const;
