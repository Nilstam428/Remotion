// Brand kit for this project. Edit per video — every scene reads from here, so the same template
// can be reused for the next Royal Feel reel (or a different brand) without touching components.
export interface BrandDetail {
  /** Icon key: "pin" | "phone" | "whatsapp" | "web" | "clock" | "mail". */
  icon: "pin" | "phone" | "whatsapp" | "web" | "clock" | "mail";
  label: string;
  value: string;
}

export interface Brand {
  name: string;
  /** Transparent logo under assets/. */
  logo: string;
  tagline: string;
  /** Chapter labels for the segmented progress bar (in order). */
  chapters: string[];
  /** Outro contact lines. */
  details: BrandDetail[];
  /** Outro call-to-action button text. */
  cta: string;
}

export const brand: Brand = {
  name: "Royal Feel Laminate",
  logo: "images/brand/logo.png",
  tagline: "The Signature of Premium Interiors",
  chapters: ["HOOK", "PROBLEM", "SOLUTION", "PROOF", "RESULT"],
  details: [
    { icon: "pin", label: "Experience Centre", value: "Near Gota Flyover, S.G. Highway, Ahmedabad" },
    { icon: "phone", label: "Call", value: "+91 97246 57046" },
    { icon: "whatsapp", label: "WhatsApp", value: "Sample request on WhatsApp" },
    { icon: "web", label: "Email", value: "info@royalfeellaminate.com" },
  ],
  cta: "Visit the Experience Centre",
};
