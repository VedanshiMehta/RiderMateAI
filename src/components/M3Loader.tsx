import React, { useEffect } from "react";
import { StyleSheet } from "react-native";
import Animated, {
  Easing,
  useAnimatedProps,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from "react-native-reanimated";
import Svg, { Circle, Path } from "react-native-svg";

const AnimatedPath = Animated.createAnimatedComponent(Path);

interface M3LoaderProps {
  size?: number;
  color?: string;
}

export function M3Loader({ size = 48, color = "#c7df00" }: M3LoaderProps) {
  // progress shared value controls the shape morphing phase and amplitude
  const progress = useSharedValue(0);

  // rotation shared value controls the overall rotation of the indicator
  const rotation = useSharedValue(0);

  useEffect(() => {
    // 3-second cycle for morphing
    progress.value = withRepeat(
      withTiming(1, { duration: 3000, easing: Easing.linear }),
      -1,
      false,
    );

    // 2.5-second cycle for overall rotation (slightly offset to look more organic)
    rotation.value = withRepeat(
      withTiming(360, { duration: 2500, easing: Easing.linear }),
      -1,
      false,
    );
  }, []);

  // Compute the shape path dynamically on the UI thread
  const animatedProps = useAnimatedProps(() => {
    const cx = 24;
    const cy = 24;
    const baseRadius = 15;
    const t = progress.value;

    // Morph the wave amplitude up and down twice per 3s cycle:
    // t = 0 (0 amplitude) -> t = 0.25 (max amplitude) -> t = 0.5 (0 amplitude)
    // -> t = 0.75 (max amplitude) -> t = 1.0 (0 amplitude)
    const amplitude = Math.abs(Math.sin(t * Math.PI * 2)) * 4.5;

    // Toggle the number of lobes between 5 and 8.
    // The switch happens seamlessly when amplitude is 0 (at t = 0.5 and t = 1.0),
    // so there is no visual jump!
    const N = t < 0.5 ? 5 : 8;

    // Shift wave phase as it rotates
    const phase = t * Math.PI * 4;

    const points = 100;
    let d = "";

    for (let i = 0; i < points; i++) {
      const theta = (i / points) * Math.PI * 2;
      const r = baseRadius + amplitude * Math.cos(N * theta - phase);
      const x = cx + r * Math.cos(theta);
      const y = cy + r * Math.sin(theta);

      if (i === 0) {
        d += `M ${x.toFixed(2)} ${y.toFixed(2)}`;
      } else {
        d += ` L ${x.toFixed(2)} ${y.toFixed(2)}`;
      }
    }

    d += " Z";

    return { d };
  });

  // Animated styles for overall rotation
  const animatedStyle = useAnimatedStyle(() => {
    return {
      transform: [{ rotate: `${rotation.value}deg` }],
    };
  });

  return (
    <Animated.View
      style={[styles.container, { width: size, height: size }, animatedStyle]}
    >
      <Svg width="100%" height="100%" viewBox="0 0 48 48">
        {/* Subtle outer bounds circle (teh big circle out) with a light tint of the loading color */}
        <Circle
          cx={24}
          cy={24}
          r={22}
          stroke={color}
          strokeWidth={1}
          strokeOpacity={0.3}
          fill={color}
          fillOpacity={0.3}
        />
        {/* Shape morphing inner loader (star/burst type loader) */}
        <AnimatedPath animatedProps={animatedProps} fill={color} />
      </Svg>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    justifyContent: "center",
    alignItems: "center",
  },
});
