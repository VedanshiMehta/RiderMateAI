import { MaterialIcons } from "@expo/vector-icons";
import { StatusBar } from "expo-status-bar";
import { SymbolView } from "expo-symbols";
import {
  Animated,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import Svg, { Defs, RadialGradient, Rect, Stop } from "react-native-svg";
import { useRouter } from "expo-router";
import { useState } from "react";

const accent = "#c7df00";
const ink = "#111923";
const muted = "#65707d";
const condensedFont = Platform.select({
  web: "Arial Narrow",
  ios: "AvenirNextCondensed-Heavy",
  default: "sans-serif-condensed",
});

const featureCards = [
  {
    title: "COACH",
    icon: { ios: "bolt", android: "bolt", web: "bolt" },
  },
  {
    title: "SAFETY",
    icon: {
      ios: "checkmark.shield",
      android: "verified_user",
      web: "verified_user",
    },
  },
  {
    title: "COMMUNITY",
    icon: { ios: "bicycle", android: "pedal_bike", web: "pedal_bike" },
  },
] as const;

export default function OnboardingScreen() {
  const router = useRouter();
  const [ctaScale] = useState(() => new Animated.Value(1));

  const animateCta = (toValue: number) => {
    Animated.spring(ctaScale, {
      toValue,
      useNativeDriver: true,
      speed: 22,
      bounciness: 7,
    }).start();
  };
  
  return (
    <View style={styles.paper}>
      <StatusBar hidden />
      
      {/* Full Screen Ambient Radial Background */}
      <Svg height="100%" width="100%" style={StyleSheet.absoluteFill}>
        <Defs>
          <RadialGradient
            id="gradGreen"
            cx="100%"
            cy="0%"
            rx="80%"
            ry="80%"
          >
            <Stop offset="0" stopColor="rgba(237, 247, 166, 0.95)" stopOpacity="1" />
            <Stop offset="1" stopColor="rgba(251, 251, 244, 0)" stopOpacity="0" />
          </RadialGradient>
          <RadialGradient
            id="gradPink"
            cx="0%"
            cy="100%"
            rx="80%"
            ry="80%"
          >
            <Stop offset="0" stopColor="rgba(255, 228, 220, 0.95)" stopOpacity="1" />
            <Stop offset="1" stopColor="rgba(251, 251, 244, 0)" stopOpacity="0" />
          </RadialGradient>
        </Defs>
        <Rect x="0" y="0" width="100%" height="100%" fill="url(#gradGreen)" />
        <Rect x="0" y="0" width="100%" height="100%" fill="url(#gradPink)" />
      </Svg>

      <Grid />

      <ScrollView
        bounces={false}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.nav}>
          <View style={styles.brand}>
            <View style={styles.logoMark}>
              <MaterialIcons name="directions-bike" size={20} color={ink} />
            </View>
            <Text style={styles.brandText}>RIDR</Text>
          </View>
          <Text style={styles.version}>v1.0 - BETA</Text>
        </View>

        <View style={styles.hero}>
          <Text style={styles.kicker}>AI . RIDING . COACH</Text>
          <Text style={styles.headline}>
            RIDE{"\n"}
            <Text style={styles.headlineAccent}>SMARTER.</Text>
            {"\n"}RIDE SAFER.
          </Text>
          <Text style={styles.copy}>
            Real-time coaching, fatigue detection, hazard alerts and a
            road-quality map - built for every kilometre.
          </Text>
        </View>

        <View style={styles.features}>
          {featureCards.map((item) => (
            <View key={item.title} style={styles.featureCard}>
              {item.title === "COMMUNITY" ? (
                <MaterialIcons
                  name="directions-bike"
                  size={20}
                  color={accent}
                />
              ) : (
                <SymbolView name={item.icon} size={20} tintColor={accent} />
              )}
              <Text style={styles.featureText}>{item.title}</Text>
            </View>
          ))}
        </View>

        <View style={styles.spacer} />

        <Animated.View style={{ transform: [{ scale: ctaScale }] }}>
          <Pressable
            style={styles.cta}
            onPress={() => router.push("/(auth)" as any)}
            onHoverIn={() => animateCta(1.02)}
            onHoverOut={() => animateCta(1)}
            onPressIn={() => animateCta(0.97)}
            onPressOut={() => animateCta(1)}
          >
            <Text style={styles.ctaText}>GET STARTED</Text>
            <View style={styles.ctaIcon}>
              <SymbolView
                name={{
                  ios: "arrow.right",
                  android: "arrow_forward",
                  web: "arrow_forward",
                }}
                size={24}
                tintColor={accent}
              />
            </View>
          </Pressable>
        </Animated.View>

        <Text style={styles.terms}>
          By continuing you agree to our <Text style={styles.link}>Terms</Text>{" "}
          & <Text style={styles.link}>Privacy</Text>
        </Text>
      </ScrollView>
    </View>
  );
}

function Grid() {
  return (
    <View style={StyleSheet.absoluteFill}>
      {Array.from({ length: 40 }).map((_, index) => (
        <View
          key={`v-${index}`}
          style={[styles.gridLineVertical, { left: index * 24 }]}
        />
      ))}
      {Array.from({ length: 80 }).map((_, index) => (
        <View
          key={`h-${index}`}
          style={[styles.gridLineHorizontal, { top: index * 24 }]}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  paper: {
    flex: 1,
    backgroundColor: "#fbfbf4",
  },
  gridLineVertical: {
    position: "absolute",
    top: 0,
    bottom: 0,
    width: StyleSheet.hairlineWidth,
    backgroundColor: "rgba(17, 25, 35, 0.055)",
  },
  gridLineHorizontal: {
    position: "absolute",
    left: 0,
    right: 0,
    height: StyleSheet.hairlineWidth,
    backgroundColor: "rgba(17, 25, 35, 0.055)",
  },
  content: {
    minHeight: "100%",
    paddingHorizontal: 24,
    paddingTop: 56,
    paddingBottom: 16,
  },
  nav: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  brand: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  logoMark: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: accent,
    alignItems: "center",
    justifyContent: "center",
  },
  brandText: {
    color: ink,
    fontSize: 20,
    fontFamily: condensedFont,
    fontWeight: "900",
    letterSpacing: 0,
  },
  version: {
    color: muted,
    fontSize: 11,
    fontFamily: "monospace",
    letterSpacing: 0,
  },
  hero: {
    marginTop: 72,
  },
  kicker: {
    color: accent,
    fontSize: 10,
    fontFamily: "monospace",
    letterSpacing: 4,
    marginBottom: 14,
    fontWeight: "600",
  },
  headline: {
    color: ink,
    fontSize: 46,
    lineHeight: 62,
    fontFamily: condensedFont,
    fontWeight: "900",
    letterSpacing: 0,
  },
  headlineAccent: {
    color: accent,
  },
  copy: {
    marginTop: 20,
    color: muted,
    fontSize: 15,
    lineHeight: 24,
    maxWidth: 340,
    letterSpacing: 0,
  },
  features: {
    flexDirection: "row",
    gap: 12,
    marginTop: 40,
  },
  featureCard: {
    flex: 1,
    height: 80,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: "rgba(17, 25, 35, 0.12)",
    backgroundColor: "rgba(255, 255, 255, 0.68)",
    paddingHorizontal: 12,
    paddingVertical: 16,
    justifyContent: "space-between",
  },
  featureText: {
    color: "rgba(17, 25, 35, 0.6)",
    fontSize: 10,
    fontFamily: "monospace",
    fontWeight: "500",
    letterSpacing: 1,
    textTransform: "uppercase",
  },
  spacer: {
    flexGrow: 1,
    minHeight: 96,
  },
  cta: {
    height: 80,
    borderRadius: 24,
    backgroundColor: accent,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingLeft: 24,
    paddingRight: 24,
  },
  ctaText: {
    color: ink,
    fontSize: 15,
    fontWeight: "700",
    letterSpacing: 0,
  },
  ctaIcon: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: ink,
    alignItems: "center",
    justifyContent: "center",
  },
  terms: {
    color: muted,
    fontSize: 12,
    textAlign: "center",
    marginTop: 18,
    letterSpacing: 0,
    paddingBottom: 30,
  },
  link: {
    color: ink,
    textDecorationLine: "underline",
  },
});
