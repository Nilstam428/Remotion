import React from "react";
import { AbsoluteFill, useVideoConfig } from "remotion";
import { SlamText } from "../components/Kinetic";
import { colors } from "../components/tokens";

/** Example CTA scene — replace with your own. */
export const SC02Outro: React.FC = () => {
  const { width, height } = useVideoConfig();
  const unit = Math.min(width, height);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", flexDirection: "column", gap: unit * 0.01 }}>
      <SlamText at={8} size={Math.round(unit * 0.16)} color={colors.white}>
        Follow
      </SlamText>
      <SlamText at={20} size={Math.round(unit * 0.12)} color="#E9FEFF" glowColor={colors.cyan}>
        for more
      </SlamText>
    </AbsoluteFill>
  );
};
