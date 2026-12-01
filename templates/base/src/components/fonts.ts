import { loadFont } from "@remotion/fonts";
import { staticFile } from "remotion";

let started = false;

/** Loads the OFL fonts from assets/fonts. loadFont() holds the render via delayRender until ready. */
export const ensureFonts = (): void => {
  if (started) return;
  started = true;
  void Promise.all([
    loadFont({ family: "Anton", url: staticFile("fonts/Anton-Regular.woff2"), weight: "400", display: "block" }),
    loadFont({ family: "Space Grotesk", url: staticFile("fonts/SpaceGrotesk-Medium.woff2"), weight: "500", display: "block" }),
    loadFont({ family: "Space Grotesk", url: staticFile("fonts/SpaceGrotesk-Bold.woff2"), weight: "700", display: "block" }),
    loadFont({ family: "JetBrains Mono", url: staticFile("fonts/JetBrainsMono-Medium.woff2"), weight: "500", display: "block" }),
  ]);
};
