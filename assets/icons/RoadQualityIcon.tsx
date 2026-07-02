import * as React from "react";
import Svg, { Circle, Path } from "react-native-svg";

export function RoadQualityIcon({ size = 24, color = "currentColor" }) {
  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <Circle cx="6" cy="6" r="2" />
      <Circle cx="18" cy="18" r="2" />
      <Path d="M 8 6 L 16 6 A 3 3 0 0 1 19 9 A 3 3 0 0 1 16 12 L 8 12 A 3 3 0 0 0 5 15 A 3 3 0 0 0 8 18 L 16 18" />
    </Svg>
  );
}
