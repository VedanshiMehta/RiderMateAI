import { Feather, Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import React from "react";
import {
  Dimensions,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Circle } from "react-native-svg";
import { useRouter } from "expo-router";
import { useRide } from "../../context/RideContext";

const { width } = Dimensions.get("window");

const accent = "#c7df00";
const ink = "#111923";
const muted = "#65707d";
const paper = "#ffffff";
const red = "#e53935";
const orange = "#f4a261";

const formatTime = (seconds: number) => {
  const m = Math.floor(seconds / 60).toString().padStart(2, '0');
  const s = (seconds % 60).toString().padStart(2, '0');
  if (seconds >= 3600) {
    const h = Math.floor(seconds / 3600).toString().padStart(2, '0');
    return `${h}:${m}:${s}`;
  }
  return `${m}:${s}`;
};

export default function RideScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { isRiding, speed, distance, elapsedTime, score, startRide, endRide } = useRide();

  // Speedometer SVG properties
  const radius = width * 0.35;
  const strokeWidth = 14;
  const circumference = 2 * Math.PI * radius;
  // Calculate stroke offset based on speed (assuming max speed 200 for full circle)
  const maxSpeed = 200;
  const speedRatio = Math.min(speed / maxSpeed, 1);
  // Arc representing speed progress
  const strokeDashoffset = circumference * (1 - speedRatio);

  return (
    <LinearGradient
      colors={["#f0f5d5", "#ffffff", "#ffffff"]}
      locations={[0, 0.4, 1]}
      style={[styles.container, { paddingTop: insets.top }]}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Header Section */}
        {isRiding ? (
          <View style={styles.headerRow}>
            <View>
              <Text style={styles.kicker}>RIDE IN PROGRESS</Text>
              <Text style={styles.title}>ACTIVE RIDE</Text>
            </View>
            <View style={styles.liveBadge}>
              <View style={styles.liveDot} />
              <Text style={styles.liveText}>LIVE</Text>
            </View>
          </View>
        ) : (
          <View style={styles.headerRow}>
            <View>
              <Text style={styles.kicker}>READY TO RIDE</Text>
              <Text style={styles.title}>START A RIDE</Text>
            </View>
          </View>
        )}

        {/* Speedometer Circle */}
        <View style={styles.speedometerContainer}>
          <Svg width={radius * 2 + strokeWidth * 2} height={radius * 2 + strokeWidth * 2}>
            {/* Background empty track */}
            <Circle
              cx={radius + strokeWidth}
              cy={radius + strokeWidth}
              r={radius}
              stroke="rgba(17, 25, 35, 0.08)"
              strokeWidth={strokeWidth}
              fill="none"
            />
            {/* Foreground progress track */}
            {isRiding && (
              <Circle
                cx={radius + strokeWidth}
                cy={radius + strokeWidth}
                r={radius}
                stroke={accent}
                strokeWidth={strokeWidth}
                fill="none"
                strokeDasharray={circumference}
                strokeDashoffset={strokeDashoffset}
                strokeLinecap="round"
                rotation="-90"
                originX={radius + strokeWidth}
                originY={radius + strokeWidth}
              />
            )}
          </Svg>

          {/* Central Speed Data */}
          <View style={styles.speedDataWrapper}>
            <Text style={styles.speedNumber}>{Math.round(speed)}</Text>
            <Text style={styles.speedUnit}>KM / H</Text>
          </View>
        </View>

        {/* Stats Row */}
        <View style={styles.statsRow}>
          <View style={styles.statCard}>
            <Text style={styles.statValue}>{distance.toFixed(1)}</Text>
            <Text style={styles.statLabel}>KM</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statValue}>{formatTime(elapsedTime)}</Text>
            <Text style={styles.statLabel}>TIME</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={[styles.statValue, isRiding && { color: "#c7df00" }]}>
              {isRiding ? score : "—"}
            </Text>
            <Text style={styles.statLabel}>SCORE</Text>
          </View>
        </View>

        {/* Dynamic Content based on State */}
        {!isRiding ? (
          <>
            {/* START RIDE BUTTON */}
            <Pressable
              style={styles.startBtn}
              onPress={startRide}
            >
              <Ionicons name="play" size={24} color={ink} style={{ marginRight: 8 }} />
              <Text style={styles.startBtnText}>START RIDE</Text>
            </Pressable>

            {/* Pre-ride cards */}
            <View style={styles.preRideCardsRow}>
              <Pressable style={styles.preRideCard} onPress={() => router.push("/(tabs)/map" as never)}>
                <Ionicons name="location-outline" size={16} color={accent} style={styles.preRideIcon} />
                <Text style={styles.preRideTitle}>Plan route</Text>
                <Text style={styles.preRideDesc}>Pick destination</Text>
              </Pressable>
              <View style={styles.preRideCard}>
                <Ionicons name="speedometer-outline" size={16} color={accent} style={styles.preRideIcon} />
                <Text style={styles.preRideTitle}>Quick ride</Text>
                <Text style={styles.preRideDesc}>Auto-track everything</Text>
              </View>
            </View>
          </>
        ) : (
          <>
            {/* Active Alerts */}
            <View style={[styles.alertCard, { backgroundColor: "#fff5eb", borderColor: "#ffe0b2" }]}>
              <MaterialCommunityIcons name="weather-windy" size={24} color={orange} style={styles.alertIcon} />
              <View>
                <Text style={styles.alertTitle}>Crosswind ahead</Text>
                <Text style={styles.alertDesc}>1.2 km · gusts 32 km/h</Text>
              </View>
            </View>
            
            <View style={[styles.alertCard, { backgroundColor: "#f8fae6", borderColor: "#dbe8a6" }]}>
              <Feather name="navigation" size={20} color="#a0b800" style={styles.alertIcon} />
              <View>
                <Text style={styles.alertTitle}>Right turn in 400 m</Text>
                <Text style={styles.alertDesc}>Carter Road</Text>
              </View>
            </View>

            {/* END RIDE BUTTON */}
            <Pressable
              style={styles.endBtn}
              onPress={endRide}
            >
              <Ionicons name="square" size={18} color={paper} style={{ marginRight: 10 }} />
              <Text style={styles.endBtnText}>END RIDE</Text>
            </Pressable>

            {/* Quick Control Circular Buttons */}
            <View style={styles.controlsRow}>
              <Pressable style={styles.controlBtn}>
                <Ionicons name="pause-outline" size={20} color={ink} />
              </Pressable>
              <Pressable style={styles.controlBtn}>
                <Ionicons name="musical-notes-outline" size={20} color={ink} />
              </Pressable>
              <Pressable style={styles.controlBtn}>
                <Ionicons name="mic-outline" size={20} color={ink} />
              </Pressable>
              <Pressable style={styles.controlBtn}>
                <Ionicons name="call-outline" size={20} color={ink} />
              </Pressable>
            </View>
          </>
        )}
      </ScrollView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    padding: 24,
    paddingBottom: 120, // space for tab bar
  },
  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-end",
    marginBottom: 40,
  },
  kicker: {
    fontFamily: "RobotoMono_500Medium",
    fontSize: 10,
    color: "#8a967a",
    letterSpacing: 2,
    marginBottom: 4,
  },
  title: {
    fontFamily: "Oswald_700Bold",
    fontSize: 36,
    color: ink,
    textTransform: "uppercase",
    lineHeight: 40,
  },
  liveBadge: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(199, 223, 0, 0.3)",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    marginBottom: 6,
  },
  liveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: "#008a38",
    marginRight: 6,
  },
  liveText: {
    fontFamily: "RobotoMono_500Medium",
    fontSize: 10,
    color: "#008a38",
    letterSpacing: 1,
  },
  speedometerContainer: {
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 40,
  },
  speedDataWrapper: {
    position: "absolute",
    alignItems: "center",
    justifyContent: "center",
  },
  speedNumber: {
    fontFamily: "Oswald_700Bold",
    fontSize: 88,
    color: ink,
    lineHeight: 96,
  },
  speedUnit: {
    fontFamily: "RobotoMono_500Medium",
    fontSize: 12,
    color: muted,
    letterSpacing: 4,
  },
  speedSubtext: {
    fontFamily: "Inter_400Regular",
    fontSize: 13,
    color: "#5c6670",
    marginTop: 12,
  },
  statsRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 12,
    marginBottom: 32,
  },
  statCard: {
    flex: 1,
    backgroundColor: paper,
    borderRadius: 24,
    paddingVertical: 20,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "rgba(17, 25, 35, 0.06)",
  },
  statValue: {
    fontFamily: "Oswald_700Bold",
    fontSize: 20,
    color: ink,
    marginBottom: 4,
  },
  statLabel: {
    fontFamily: "RobotoMono_500Medium",
    fontSize: 9,
    color: muted,
    letterSpacing: 2,
  },
  startBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: accent,
    borderRadius: 24,
    height: 72,
    marginBottom: 20,
    shadowColor: accent,
    shadowOpacity: 0.3,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
    elevation: 8,
  },
  startBtnText: {
    fontFamily: "Oswald_700Bold",
    fontSize: 18,
    color: ink,
    letterSpacing: 0.5,
  },
  preRideCardsRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 12,
  },
  preRideCard: {
    flex: 1,
    backgroundColor: paper,
    borderRadius: 24,
    padding: 20,
    borderWidth: 1,
    borderColor: "rgba(17, 25, 35, 0.06)",
  },
  preRideIcon: {
    marginBottom: 12,
  },
  preRideTitle: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 14,
    color: ink,
    marginBottom: 4,
  },
  preRideDesc: {
    fontFamily: "Inter_400Regular",
    fontSize: 12,
    color: muted,
  },
  alertCard: {
    flexDirection: "row",
    alignItems: "center",
    padding: 16,
    borderRadius: 20,
    borderWidth: 1,
    marginBottom: 12,
  },
  alertIcon: {
    marginRight: 16,
  },
  alertTitle: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 14,
    color: ink,
    marginBottom: 2,
  },
  alertDesc: {
    fontFamily: "Inter_400Regular",
    fontSize: 12,
    color: muted,
  },
  endBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: red,
    borderRadius: 24,
    height: 72,
    marginTop: 20,
    marginBottom: 24,
    shadowColor: red,
    shadowOpacity: 0.25,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
    elevation: 8,
  },
  endBtnText: {
    fontFamily: "Oswald_700Bold",
    fontSize: 18,
    color: paper,
    letterSpacing: 0.5,
  },
  controlsRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 12,
  },
  controlBtn: {
    flex: 1,
    backgroundColor: paper,
    height: 56,
    borderRadius: 28,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "rgba(17, 25, 35, 0.06)",
  },
});
