import * as React from "react";
import Svg, { Rect, Line } from "react-native-svg";

export function BarricadeIcon({ size = 24, color = "#e67700" }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      {/* Board */}
      <Rect x="4" y="9" width="16" height="6" rx="0.5" stroke={color} strokeWidth="1.8" />
      {/* Diagonal stripes inside the board */}
      <Line x1="7" y1="9" x2="10" y2="15" stroke={color} strokeWidth="1.5" />
      <Line x1="11" y1="9" x2="14" y2="15" stroke={color} strokeWidth="1.5" />
      <Line x1="15" y1="9" x2="18" y2="15" stroke={color} strokeWidth="1.5" />
      {/* Vertical posts */}
      <Line x1="7" y1="5" x2="7" y2="9" stroke={color} strokeWidth="1.8" />
      <Line x1="7" y1="15" x2="7" y2="20" stroke={color} strokeWidth="1.8" />
      <Line x1="17" y1="5" x2="17" y2="9" stroke={color} strokeWidth="1.8" />
      <Line x1="17" y1="15" x2="17" y2="20" stroke={color} strokeWidth="1.8" />
    </Svg>
  );
}
