import React from "react";
import Svg, { Rect, Path } from "react-native-svg";

export const ObdIcon = ({ size = 20, color = "#ff9500" }: { size?: number; color?: string }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <Rect x="4" y="6" width="6" height="6" rx="1" />
    <Path d="M5 6V4M9 6V4" />
    <Path d="M7 12v3a3 3 0 0 0 6 0V9a3 3 0 0 1 6 0v5" />
    <Rect x="16" y="14" width="6" height="6" rx="1" />
    <Path d="M17 20v2M21 20v2" />
  </Svg>
);
