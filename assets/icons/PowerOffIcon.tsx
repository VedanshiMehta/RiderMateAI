import React from "react";
import Svg, { Path, Line } from "react-native-svg";

export const PowerOffIcon = ({ size = 24, color = "#000" }: { size?: number; color?: string }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <Path d="M18.36 6.64a9 9 0 1 1-12.73 0" />
    <Line x1="12" y1="2" x2="12" y2="12" />
    <Line x1="4" y1="4" x2="20" y2="20" />
  </Svg>
);
