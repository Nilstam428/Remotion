// Brand kit for this project — retailer / channel-partner reel.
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
  chapters: ["HOOK", "RANGE", "ORDER", "REWARDS", "PARTNER"],
  details: [
    { icon: "whatsapp", label: "Partner inquiry", value: "WhatsApp us · Get the catalogue" },
    { icon: "phone", label: "Call", value: "+91 97246 57046" },
    { icon: "pin", label: "Experience Centre", value: "Near Gota Flyover, S.G. Highway, Ahmedabad" },
    { icon: "mail", label: "Email", value: "info@royalfeellaminate.com" },
  ],
  cta: "Become a Channel Partner",
};
