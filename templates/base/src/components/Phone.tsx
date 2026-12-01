import React from "react";
import { alpha, boxGlow, colors, fonts } from "./tokens";
import { Icon, type IconName } from "./Icon";

export const PHONE = { left: 260, top: 190, width: 560, height: 1040 } as const;

/** Neon-outlined phone; children render inside the screen (coordinates relative to screen). */
export const Phone: React.FC<{ children?: React.ReactNode; brightness?: number; glowColor?: string; style?: React.CSSProperties }> = ({
  children,
  brightness = 1,
  glowColor = colors.cyan,
  style,
}) => (
  <div
    style={{
      position: "absolute",
      left: PHONE.left,
      top: PHONE.top,
      width: PHONE.width,
      height: PHONE.height,
      borderRadius: 72,
      border: `4px solid ${alpha(glowColor, 0.75)}`,
      boxShadow: `${boxGlow(glowColor, 1.2)}, 0 40px 120px rgba(0,0,0,0.8)`,
      background: `linear-gradient(180deg, ${alpha("#101a3a", 0.55 + 0.4 * brightness)} 0%, ${alpha("#070a18", 0.92)} 100%)`,
      overflow: "hidden",
      ...style,
    }}
  >
    {/* notch */}
    <div style={{ position: "absolute", left: 200, top: 22, width: 160, height: 34, borderRadius: 20, backgroundColor: "#000" }} />
    <div style={{ position: "absolute", inset: 0, opacity: 0.45 + 0.55 * brightness }}>{children}</div>
  </div>
);

export interface NotificationCardProps {
  icon: IconName;
  accent: string;
  title: string;
  subtitle: string;
  big?: boolean;
  style?: React.CSSProperties;
}

/** Phone notification card. */
export const NotificationCard: React.FC<NotificationCardProps> = ({ icon, accent, title, subtitle, big = false, style }) => (
  <div
    style={{
      position: "absolute",
      left: 26,
      width: PHONE.width - 60,
      display: "flex",
      alignItems: "center",
      gap: 20,
      padding: "20px 22px",
      borderRadius: 30,
      background: colors.panel,
      border: `2px solid ${alpha(accent, 0.8)}`,
      boxShadow: boxGlow(accent, big ? 1.4 : 0.9),
      ...style,
    }}
  >
    <div
      style={{
        width: 72,
        height: 72,
        flexShrink: 0,
        borderRadius: 22,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: alpha(accent, 0.16),
        border: `2px solid ${alpha(accent, 0.6)}`,
      }}
    >
      <Icon name={icon} size={42} color={accent} strokeWidth={2.4} />
    </div>
    <div style={{ display: "flex", flexDirection: "column", gap: 6, minWidth: 0 }}>
      <div
        style={{
          fontFamily: big ? fonts.display : fonts.ui,
          fontWeight: big ? 400 : 700,
          fontSize: big ? 66 : 44,
          lineHeight: 1,
          color: big ? accent : colors.white,
          textTransform: big ? "uppercase" : undefined,
          textShadow: big ? `0 0 18px ${alpha(accent, 0.8)}` : undefined,
          whiteSpace: "nowrap",
        }}
      >
        {title}
      </div>
      <div style={{ fontFamily: fonts.mono, fontWeight: 500, fontSize: 24, color: colors.muted, whiteSpace: "nowrap" }}>{subtitle}</div>
    </div>
  </div>
);
