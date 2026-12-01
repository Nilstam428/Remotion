import React from "react";

export type IconName =
  | "eye" | "spark" | "bolt" | "check" | "plane" | "search" | "seat" | "mail" | "calendar" | "code"
  | "chip" | "hand" | "database" | "shield" | "target" | "bubble" | "plus" | "moon" | "alert" | "user" | "loop" | "bell";

// 24×24 line icons, stroke = currentColor. Original drawings (no third-party icon set).
const PATHS: Record<IconName, React.ReactNode> = {
  eye: (<><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z" /><circle cx="12" cy="12" r="3.2" /></>),
  spark: (<><path d="M12 2v5M12 17v5M2 12h5M17 12h5M4.9 4.9l3.5 3.5M15.6 15.6l3.5 3.5M4.9 19.1l3.5-3.5M15.6 8.4l3.5-3.5" /></>),
  bolt: (<path d="M13 2L4 14h7l-1 8 9-12h-7l1-8z" />),
  check: (<path d="M4 12.5l5 5L20 6.5" />),
  plane: (<path d="M2.5 13.5l7.5-2.2V5.5a2 2 0 014 0v5.8l7.5 2.2v2.3l-7.5-1.6v4.3l2.5 1.8v1.7L12 21l-4.5 1v-1.7l2.5-1.8v-4.3L2.5 15.8z" />),
  search: (<><circle cx="10.5" cy="10.5" r="6.5" /><path d="M15.5 15.5L21 21" /></>),
  seat: (<><path d="M7 3h6a2 2 0 012 2v8H9a2 2 0 01-2-2V3z" /><path d="M5 13h12a2 2 0 012 2v2H5zM7 17v4M17 17v4" /></>),
  mail: (<><rect x="3" y="5" width="18" height="14" rx="2" /><path d="M3.5 6.5L12 13l8.5-6.5" /></>),
  calendar: (<><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M3 10h18M8 3v4M16 3v4" /></>),
  code: (<path d="M8 7l-5 5 5 5M16 7l5 5-5 5M13.5 4l-3 16" />),
  chip: (<><rect x="6" y="6" width="12" height="12" rx="2" /><rect x="9.5" y="9.5" width="5" height="5" rx="1" /><path d="M9 2v4M15 2v4M9 18v4M15 18v4M2 9h4M2 15h4M18 9h4M18 15h4" /></>),
  hand: (<path d="M8 13V5.5a1.5 1.5 0 013 0V11M11 10.5V4a1.5 1.5 0 013 0v6.5M14 10.5V5.5a1.5 1.5 0 013 0V14c0 4.4-3 8-7.5 8-2.6 0-4.3-1.3-5.6-3.4L2.5 15a1.6 1.6 0 012.6-1.8L8 16" />),
  database: (<><ellipse cx="12" cy="5.5" rx="8" ry="3" /><path d="M4 5.5v13c0 1.7 3.6 3 8 3s8-1.3 8-3v-13M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3" /></>),
  shield: (<path d="M12 2l8 3v6c0 5.2-3.4 9.4-8 11-4.6-1.6-8-5.8-8-11V5l8-3z" />),
  target: (<><circle cx="12" cy="12" r="9" /><circle cx="12" cy="12" r="5" /><circle cx="12" cy="12" r="1.2" /></>),
  bubble: (<path d="M4 5h16a1 1 0 011 1v10a1 1 0 01-1 1H10l-5 4v-4H4a1 1 0 01-1-1V6a1 1 0 011-1z" />),
  plus: (<path d="M12 5v14M5 12h14" />),
  moon: (<path d="M20 14.5A8.5 8.5 0 119.5 4a7 7 0 0010.5 10.5z" />),
  alert: (<><path d="M12 3L2 20.5h20L12 3z" /><path d="M12 9.5v5M12 17.5v.5" /></>),
  user: (<><circle cx="12" cy="8" r="4" /><path d="M4 21c1.2-4 4.3-6 8-6s6.8 2 8 6" /></>),
  loop: (<><path d="M20 11a8 8 0 00-14.3-4.9L4 8M4 13a8 8 0 0014.3 4.9L20 16" /><path d="M4 3.5V8h4.5M20 20.5V16h-4.5" /></>),
  bell: (<><path d="M6 16V11a6 6 0 0112 0v5l2 2H4l2-2z" /><path d="M10 20.5a2 2 0 004 0" /></>),
};

export const Icon: React.FC<{ name: IconName; size: number; color: string; strokeWidth?: number; style?: React.CSSProperties }> = ({
  name,
  size,
  color,
  strokeWidth = 2,
  style,
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke={color}
    strokeWidth={strokeWidth}
    strokeLinecap="round"
    strokeLinejoin="round"
    style={{ display: "block", overflow: "visible", filter: `drop-shadow(0 0 6px ${color})`, ...style }}
  >
    {PATHS[name]}
  </svg>
);
