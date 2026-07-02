import * as React from "react";
import Svg, { Path } from "react-native-svg";

export function WaterLoggingIcon({ size = 24, color = "#e67700" }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      {/* Left smaller droplet */}
      <Path 
        d="M8.5 8 C8.5 8 5.5 12 5.5 14.5 C5.5 16.5 7 18 9 18 C11 18 12.5 16.5 12.5 14.5 C12.5 12 9.5 8 9.5 8 Z" 
        stroke={color} 
        strokeWidth="1.8" 
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Right larger droplet */}
      <Path 
        d="M14.5 4 C14.5 4 10.5 10 10.5 13 C10.5 15.5 12.5 17.5 15 17.5 C17.5 17.5 19.5 15.5 19.5 13 C19.5 10 15.5 4 15.5 4 Z" 
        stroke={color} 
        strokeWidth="1.8" 
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}
