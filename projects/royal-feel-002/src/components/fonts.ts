import { loadFont } from "@remotion/fonts";
import { staticFile } from "remotion";

let started = false;

/** Loads the OFL fonts from assets/fonts. loadFont() holds the render via delayRender until ready. */
export const ensureFonts = (): void => {
  if (started) return;
  started = true;
  const f = (family: string, file: string, weight: string, style: "normal" | "italic" = "normal") =>
    loadFont({ family, url: staticFile(`fonts/${file}`), weight, style, display: "block" });
  void Promise.all([
    f("Playfair Display", "PlayfairDisplay-Bold.woff2", "700"),
    f("Playfair Display", "PlayfairDisplay-BoldItalic.woff2", "700", "italic"),
    f("Playfair Display", "PlayfairDisplay-Italic.woff2", "400", "italic"),
    f("Poppins", "Poppins-Medium.woff2", "500"),
    f("Poppins", "Poppins-SemiBold.woff2", "600"),
    f("Poppins", "Poppins-Bold.woff2", "700"),
    f("Poppins", "Poppins-ExtraBold.woff2", "800"),
  ]);
};
