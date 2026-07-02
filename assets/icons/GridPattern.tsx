import React from "react";
import Svg, { Defs, Pattern, Path, Rect } from "react-native-svg";
import { StyleSheet } from "react-native";

export const GridPattern = () => (
  <Svg width="100%" height="100%" style={StyleSheet.absoluteFill}>
    <Defs>
      <Pattern id="grid" width="32" height="32" patternUnits="userSpaceOnUse">
        <Path d="M 32 0 L 0 0 0 32" fill="none" stroke="rgba(255,255,255,0.2)" strokeWidth="1" />
      </Pattern>
    </Defs>
    <Rect width="100%" height="100%" fill="url(#grid)" />
  </Svg>
);
