import React from "react";
import { AbsoluteFill, useVideoConfig } from "remotion";
import { SlamText, Tag } from "../components/Kinetic";
import { colors } from "../components/tokens";
import { videoConfig } from "../videoConfig";

/** Example scene — replace with your own (one file per scene, mapped in scenes/index.ts). */
export const SC01Intro: React.FC = () => {
  const { width, height } = useVideoConfig();
  const unit = Math.min(width, height);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", flexDirection: "column", gap: unit * 0.02 }}>
      <Tag>{videoConfig.templateVersion}</Tag>
      <SlamText at={10} size={Math.round(unit * 0.2)} color="#E9FEFF" glowColor={colors.cyan}>
        Your hook
      </SlamText>
      <SlamText at={25} size={Math.round(unit * 0.13)} color="#FFE6FA" glowColor={colors.magenta}>
        goes here.
      </SlamText>
    </AbsoluteFill>
  );
};
