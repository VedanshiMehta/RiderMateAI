import { Feather, Ionicons, MaterialCommunityIcons, MaterialIcons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { LinearGradient } from "expo-linear-gradient";
import React from "react";
import * as Location from "expo-location";
import { useRoute } from "../../context/RouteContext";
import { useLocation } from "../../context/LocationContext";
import { ICONS } from "../../constants/icons";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import Svg, {
  Defs,
  Rect,
  Stop,
  RadialGradient as SvgRadialGradient,
} from "react-native-svg";
import { useUser } from "../../context/UserContext";
import { useRouteHazards } from "../../hooks/useRouteHazards";
import { useFuelEngine } from "../../hooks/useFuelEngine";
import { useRoadQuality } from "../../hooks/useRoadQuality";
import { useRouteWeather } from "../../hooks/useRouteWeather";
import { useBleManager } from "../../contexts/BleContext";

const accent = "#c7df00";
const ink = "#111923";
const muted = "#65707d";
const paper = "#ffffff";
const bg = "#fafafa";

export default function HomeScreen() {
  const router = useRouter();
  const { user } = useUser();
  const { route } = useRoute();
  const { location, locationName } = useLocation();
  const { getDeviceByType } = useBleManager();

  const helmet = getDeviceByType("helmet");
  const isHelmetConnected = helmet && helmet.status === "CONNECTED";

  const coachingItems = [
    {
      id: "ai-coach",
      title: "AI COACH",
      desc: "Personalised tips",
      icon: "brain",
      iconType: "materialcommunity",
    },
    {
      id: "fatigue",
      title: "FATIGUE",
      desc: "Eye + yawn detect",
      icon: "moon-outline",
      iconType: "ionicons",
    },
    {
      id: "near-miss",
      title: "NEAR-MISS",
      desc: "0 events",
      tag: "THIS MONTH",
      icon: "shield-alert-outline",
      iconType: "materialcommunity",
    },
    {
      id: "maintenance",
      title: "MAINTENANCE",
      desc: "All good",
      icon: "build-outline",
      iconType: "ionicons",
    },
    {
      id: "zone-alerts",
      title: "ZONE ALERTS",
      desc: "No hazards",
      icon: "notifications-outline",
      iconType: "ionicons",
    },
    {
      id: "helmet",
      title: "HELMET",
      desc: isHelmetConnected ? `Connected · ${helmet.battery}%` : "Not connected",
      icon: "headset-outline",
      iconType: "ionicons",
    },
  ];

  const roadItems = [
    {
      id: "hazard-map",
      title: "HAZARD MAP",
      desc: "142 nearby",
      icon: "map-pin",
      iconType: "feather",
    },
    {
      id: "road-quality",
      title: "ROAD QUALITY",
      desc: "Auto-scored",
      icon: "road-quality",
      iconType: "custom",
    },
    {
      id: "fuel-ai",
      title: "FUEL AI",
      desc: "142 km left",
      icon: "gas-station-outline",
      iconType: "materialcommunity",
    },
    {
      id: "weather",
      title: "WEATHER",
      desc: "Rain in 40 min",
      icon: "cloud-rain",
      iconType: "feather",
    },
  ];

  const { profile, loadingProfile } = useUser();
  const { currentCity: startCity } = useLocation();
  const userName = profile?.userName?.toUpperCase() || "RIDER";
  const score = 87; // Mocked

  const startLat = typeof location?.coords?.latitude === "number" ? location.coords.latitude : 37.78825;
  const startLng = typeof location?.coords?.longitude === "number" ? location.coords.longitude : -122.4324;

  const { hazards } = useRouteHazards(startLat, startLng);
  const { kmRemaining } = useFuelEngine();
  const { stats } = useRoadQuality(true, false);
  const { weatherData } = useRouteWeather();

  if (loadingProfile) {
    return (
      <View
        style={[
          styles.container,
          { justifyContent: "center", alignItems: "center" },
        ]}
      >
        <ActivityIndicator size="large" color={accent} />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Top right green blur glow via SVG for perfect radial fading on both OS */}
      <View
        style={{
          position: "absolute",
          top: -200,
          right: -200,
          width: 600,
          height: 600,
        }}
        pointerEvents="none"
      >
        <Svg width="100%" height="100%">
          <Defs>
            <SvgRadialGradient
              id="glow"
              cx="50%"
              cy="50%"
              r="50%"
              fx="50%"
              fy="50%"
            >
              <Stop offset="0%" stopColor="#c7df00" stopOpacity="0.3" />
              <Stop offset="40%" stopColor="#c7df00" stopOpacity="0.1" />
              <Stop offset="100%" stopColor="#c7df00" stopOpacity="0" />
            </SvgRadialGradient>
          </Defs>
          <Rect width="100%" height="100%" fill="url(#glow)" />
        </Svg>
      </View>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.greeting}>GOOD EVENING</Text>
            <Text style={styles.userName}>{userName}</Text>
          </View>
          <View style={styles.headerIcons}>
            <Pressable style={styles.iconButton}>
              <Feather name="bell" size={20} color={ink} />
            </Pressable>
            <Pressable
              style={[
                styles.iconButton,
                { backgroundColor: profile?.avatarBackgroundColor || accent },
              ]}
            >
              <Text
                style={[
                  styles.avatarText,
                  { color: profile?.avatarTextColor || ink },
                ]}
              >
                {profile?.avatarInitials || userName.charAt(0)}
              </Text>
            </Pressable>
          </View>
        </View>

        {/* Last Ride Score */}
        <LinearGradient
          colors={["#fbfbfb", "#f5f9e0", "#edf4af"]}
          locations={[0.3, 0.7, 1]}
          start={{ x: 0, y: 1 }}
          end={{ x: 1, y: 0 }}
          style={styles.scoreCard}
        >
          <View style={styles.scoreHeader}>
            <View>
              <Text style={styles.scoreTitle}>LAST RIDE SCORE</Text>
              <View style={styles.scoreNumberContainer}>
                <Text style={styles.scoreLarge}>{score}</Text>
                <Text style={styles.scoreSmall}>/100</Text>
              </View>
            </View>
            <View
              style={{
                shadowColor: "#c7df00",
                shadowOpacity: 0.35,
                shadowRadius: 20,
                shadowOffset: {
                  width: 0,
                  height: 0,
                },
                elevation: 12,
              }}
            >
              <Pressable style={styles.playButton}>
                <Ionicons
                  name="play"
                  size={24}
                  color={ink}
                  style={{ marginLeft: 3 }}
                />
              </Pressable>
            </View>
          </View>
          <Text style={styles.routeText}>Bandra → Lonavala · 64 km</Text>
          <View style={styles.statsRow}>
            <View style={styles.statBox}>
              <Text style={[styles.statNumber, { color: "#ff8a65" }]}>4</Text>
              <Text style={styles.statLabel}>HARSH BRAKES</Text>
            </View>
            <View style={styles.statBox}>
              <Text style={styles.statNumber}>2</Text>
              <Text style={styles.statLabel}>LANE CHANGES</Text>
            </View>
            <View style={styles.statBox}>
              <Text style={styles.statNumber}>82</Text>
              <Text style={styles.statLabel}>TOP SPEED</Text>
            </View>
          </View>
        </LinearGradient>

        {/* Alerts */}
        <View style={styles.alertsContainer}>
          <View
            style={[
              styles.alertCard,
              { backgroundColor: "#fff8ec", borderColor: "#ffe0b2" },
            ]}
          >
            <View style={[styles.alertIconBox, { backgroundColor: "#ffe0b2" }]}>
              <Feather name="moon" size={16} color="#ff9800" />
            </View>
            <View style={styles.alertTextContainer}>
              <Text style={styles.alertTitle}>Take a break</Text>
              <Text style={styles.alertDesc}>
                You've been riding for 2h 14m. Fatigue risk increasing.
              </Text>
            </View>
          </View>

          <View
            style={[
              styles.alertCard,
              { backgroundColor: "#ffebee", borderColor: "#ffcdd2" },
            ]}
          >
            <View style={[styles.alertIconBox, { backgroundColor: "#ffcdd2" }]}>
              <Feather name="alert-triangle" size={16} color="#f44336" />
            </View>
            <View style={styles.alertTextContainer}>
              <Text style={styles.alertTitle}>Hazard ahead · 300 m</Text>
              <Text style={styles.alertDesc}>
                Pothole reported by 3 riders on NH-48.
              </Text>
            </View>
          </View>
        </View>

        {/* Quick Actions */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>QUICK ACTIONS</Text>
          <Text style={styles.seeAll}>SEE ALL</Text>
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.quickActionsList}
        >
          <Pressable style={styles.actionBtn} onPress={() => router.push("/(voice)/voice" as never)}>
            <Ionicons
              name="mic-outline"
              size={26}
              color={accent}
              style={styles.actionIcon}
            />
            <Text style={styles.actionText}>Voice</Text>
          </Pressable>
          <Pressable style={styles.actionBtn} onPress={() => router.push("/group" as never)}>
            <Ionicons
              name="people-outline"
              size={26}
              color={accent}
              style={styles.actionIcon}
            />
            <Text style={styles.actionText}>Group</Text>
          </Pressable>
          <Pressable style={styles.actionBtn} onPress={() => router.push("/(unlock)/unlock" as never)}>
            <Ionicons
              name="key-outline"
              size={26}
              color={accent}
              style={styles.actionIcon}
            />
            <Text style={styles.actionText}>Unlock</Text>
          </Pressable>
          <Pressable style={styles.actionBtn} onPress={() => router.push("/(record)/record" as never)}>
            <Ionicons
              name="videocam-outline"
              size={26}
              color={accent}
              style={styles.actionIcon}
            />
            <Text style={styles.actionText}>Record</Text>
          </Pressable>
        </ScrollView>

        {/* Coaching & Safety Grid */}
        <View style={[styles.sectionHeader, { marginTop: 32 }]}>
          <Text style={styles.sectionTitle}>COACHING & SAFETY</Text>
          <Text style={styles.seeAll}>SEE ALL</Text>
        </View>

        <View style={styles.gridContainer}>
          {coachingItems.map((item) => (
            <Pressable
              key={item.id}
              onPress={() => {
                if (item.id === "ai-coach") {
                  router.push("/(coach)/coach" as never);
                } else if (item.id === "fatigue") {
                  router.push("/(fatigue)/fatigue" as never);
                } else if (item.id === "near-miss") {
                  router.push("/(near-miss)/near-miss" as never);
                } else if (item.id === "maintenance") {
                  router.push("/(maintenance)/maintenance" as never);
                } else if (item.id === "zone-alerts") {
                  router.push("/(zone-alerts)/zone-alerts" as never);
                } else if (item.id === "helmet") {
                  router.push("/(helmet)/helmet" as never);
                }
              }}
              style={[
                styles.gridCard,
                {
                  backgroundColor: "#ffffff",
                  borderColor: "rgba(17, 25, 35, 0.04)",
                },
              ]}
            >
              {item.tag && <Text style={styles.cardTag}>{item.tag}</Text>}
              <View
                style={[
                  styles.cardIconCircle,
                  { backgroundColor: "rgba(199, 223, 0, 0.15)" },
                ]}
              >
                {item.iconType === "materialcommunity" ? (
                  <MaterialCommunityIcons
                    name={item.icon as any}
                    size={22}
                    color="#c7df00"
                  />
                ) : item.iconType === "ionicons" ? (
                  <Ionicons name={item.icon as any} size={22} color="#c7df00" />
                ) : (
                  <Feather name={item.icon as any} size={22} color="#c7df00" />
                )}
              </View>
              <Text style={styles.cardTitle}>{item.title}</Text>
              <Text style={styles.cardDesc}>{item.desc}</Text>
            </Pressable>
          ))}
        </View>

        {/* Roads & Trips Grid */}
        <View style={[styles.sectionHeader, { marginTop: 32 }]}>
          <Text style={styles.sectionTitle}>ROADS & TRIPS</Text>
          <Text style={styles.seeAll}>SEE ALL</Text>
        </View>

        <View style={styles.gridContainer}>
          {roadItems.map((item) => (
            <Pressable
              key={item.id}
              onPress={() => {
                if (item.id === "hazard-map") {
                  router.push("/(hazards)/hazards" as never);
                } else if (item.id === "road-quality") {
                  router.push("/(road-quality)/road-quality" as never);
                } else if (item.id === "fuel-ai") {
                  router.push("/(fuel-ai)/fuel-ai" as never);
                } else if (item.id === "weather") {
                  router.push("/(weather)/weather" as never);
                }
              }}
              style={[
                styles.gridCard,
                {
                  backgroundColor: "#ffffff",
                  borderColor: "rgba(17, 25, 35, 0.04)",
                },
              ]}
            >
              <View
                style={[
                  styles.cardIconCircle,
                  { backgroundColor: "rgba(255, 107, 107, 0.12)" },
                ]}
              >
                {item.iconType === "custom" && item.icon === "road-quality" ? (
                  <ICONS.RoadQuality size={22} color="#ff6b6b" />
                ) : item.iconType === "materialcommunity" ? (
                  <MaterialCommunityIcons
                    name={item.icon as any}
                    size={22}
                    color="#ff6b6b"
                  />
                ) : item.iconType === "materialicons" ? (
                  <MaterialIcons
                    name={item.icon as any}
                    size={22}
                    color="#ff6b6b"
                  />
                ) : item.iconType === "ionicons" ? (
                  <Ionicons name={item.icon as any} size={22} color="#ff6b6b" />
                ) : (
                  <Feather name={item.icon as any} size={22} color="#ff6b6b" />
                )}
              </View>
              <Text style={styles.cardTitle}>{item.title}</Text>
              <Text style={styles.cardDesc}>
                {item.id === "hazard-map"
                  ? `${hazards.length} nearby`
                  : item.id === "fuel-ai"
                  ? `${kmRemaining} km left`
                  : item.id === "weather"
                  ? weatherData?.current?.condition || item.desc
                  : item.id === "road-quality"
                  ? `Grade: ${stats.grade}`
                  : item.desc}
              </Text>
            </Pressable>
          ))}
        </View>

        {/* Route Planning Banner */}
        <Pressable
          style={styles.routeBannerCard}
          onPress={() => router.push("/(tabs)/map" as any)}
        >
          <View style={styles.routeBannerLeft}>
            <View style={styles.routeBannerIconCircle}>
              <Feather name="map-pin" size={16} color="#c7df00" />
            </View>
            <View>
              <Text style={styles.routeBannerTitle}>
                {route.destination ? "Change route" : "No plan"}
              </Text>
              <Text style={styles.routeBannerDesc}>
                {route.destination ? `${startCity} → ${route.destination}` : "Tap to pick a destination"}
              </Text>
            </View>
          </View>
          <Text style={styles.routeBannerAction}>OPEN MAP</Text>
        </Pressable>

        {/* Smart Helmet Section */}
        <LinearGradient
          colors={isHelmetConnected ? ["#fbd5cf", "#fcfcfc"] : ["#e2e8f0", "#fcfcfc"]}
          locations={[0, 0.7]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[styles.helmetCard, { borderColor: "rgba(17, 25, 35, 0.08)" }]}
        >
          <View style={styles.helmetHeader}>
            <View style={styles.helmetHeaderLeft}>
              <View style={[styles.helmetIconCircle, !isHelmetConnected && { backgroundColor: muted }]}>
                <Feather name={isHelmetConnected ? "headphones" : "bluetooth"} size={18} color="#ffffff" />
              </View>
              <View>
                <Text style={styles.helmetTitle}>SMART HELMET</Text>
                <Text style={styles.helmetSubtitle}>
                  {isHelmetConnected ? `CONNECTED · ${devices.helmet.battery}% BATT` : "NOT CONNECTED"}
                </Text>
              </View>
            </View>
            <View style={styles.statusContainer}>
              <View style={[styles.statusGlow, !isHelmetConnected && { backgroundColor: 'transparent' }]} />
              <View style={[styles.helmetStatusDot, !isHelmetConnected && { backgroundColor: muted }]} />
            </View>
          </View>

          <View style={styles.helmetActionsRow}>
            <Pressable style={styles.helmetActionBtn}>
              <Ionicons
                name="compass-outline"
                size={20}
                color={ink}
                style={{ marginBottom: 4 }}
              />
              <Text style={styles.helmetActionText}>NAV</Text>
            </Pressable>
            <Pressable style={styles.helmetActionBtn}>
              <Ionicons
                name="water-outline"
                size={20}
                color={ink}
                style={{ marginBottom: 4 }}
              />
              <Text style={styles.helmetActionText}>CRASH SOS</Text>
            </Pressable>
            <Pressable style={styles.helmetActionBtn}>
              <Ionicons
                name="speedometer-outline"
                size={20}
                color={ink}
                style={{ marginBottom: 4 }}
              />
              <Text style={styles.helmetActionText}>HUD</Text>
            </Pressable>
          </View>
        </LinearGradient>

        <View style={styles.spacer} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: bg,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 60,
    paddingBottom: 120,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-end",
    marginBottom: 32,
  },
  greeting: {
    fontFamily: "RobotoMono_500Medium",
    fontSize: 10,
    color: muted,
    letterSpacing: 2,
    marginBottom: 4,
  },
  userName: {
    fontFamily: "Oswald_700Bold",
    fontSize: 32,
    color: ink,
    textTransform: "uppercase",
    lineHeight: 36,
  },
  headerIcons: {
    flexDirection: "row",
    gap: 12,
  },
  iconButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: paper,
    borderWidth: 1,
    borderColor: "rgba(17, 25, 35, 0.08)",
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: {
    fontFamily: "Oswald_700Bold",
    fontSize: 20,
    color: ink,
  },
  scoreCard: {
    borderRadius: 24,
    padding: 24,
    borderWidth: 1,
    borderColor: "rgba(17,25,35,0.06)",
    marginBottom: 24,
    overflow: "hidden",
  },
  scoreHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
  },
  scoreTitle: {
    fontFamily: "RobotoMono_500Medium",
    fontSize: 10,
    color: accent,
    letterSpacing: 1.5,
    marginBottom: 8,
  },
  scoreNumberContainer: {
    flexDirection: "row",
    alignItems: "baseline",
  },
  scoreLarge: {
    fontFamily: "Oswald_700Bold",
    fontSize: 72,
    color: accent,
    lineHeight: 80,
  },
  scoreSmall: {
    fontFamily: "Oswald_700Bold",
    fontSize: 24,
    color: ink,
    marginLeft: 4,
  },
  playButton: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: accent,
    alignItems: "center",
    justifyContent: "center",
  },
  routeText: {
    fontFamily: "Inter_400Regular",
    fontSize: 13,
    color: muted,
    marginVertical: 16,
  },
  statsRow: {
    flexDirection: "row",
    gap: 12,
  },
  statBox: {
    flex: 1,
    backgroundColor: "rgba(17, 25, 35, 0.04)",
    borderRadius: 16,
    padding: 16,
  },
  statNumber: {
    fontFamily: "Oswald_700Bold",
    fontSize: 24,
    color: ink,
    marginBottom: 4,
  },
  statLabel: {
    fontFamily: "RobotoMono_500Medium",
    fontSize: 9,
    color: muted,
    letterSpacing: 1,
  },
  alertsContainer: {
    gap: 16,
    marginBottom: 32,
  },
  alertCard: {
    flexDirection: "row",
    padding: 16,
    borderRadius: 20,
    borderWidth: 1,
    alignItems: "center",
  },
  alertIconBox: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 16,
  },
  alertTextContainer: {
    flex: 1,
  },
  alertTitle: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 14,
    color: ink,
    marginBottom: 4,
  },
  alertDesc: {
    fontFamily: "Inter_400Regular",
    fontSize: 13,
    color: muted,
    lineHeight: 18,
  },
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
  },
  sectionTitle: {
    fontFamily: "Oswald_700Bold",
    fontSize: 16,
    color: ink,
    letterSpacing: 0.5,
  },
  seeAll: {
    fontFamily: "RobotoMono_500Medium",
    fontSize: 10,
    color: muted,
    letterSpacing: 1.5,
  },
  quickActionsList: {
    gap: 16,
    paddingRight: 20,
  },
  actionBtn: {
    width: 88,
    height: 88,
    backgroundColor: "#ffffff",
    borderRadius: 24,
    borderWidth: 1,
    borderColor: "rgba(17, 25, 35, 0.04)",
    alignItems: "center",
    justifyContent: "center",
  },
  actionIcon: {
    marginBottom: 8,
  },
  actionText: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 12,
    color: ink,
  },
  gridContainer: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    rowGap: 12,
    marginBottom: 16,
  },
  gridCard: {
    width: "48.5%",
    backgroundColor: paper,
    borderRadius: 24,
    padding: 16,
    borderWidth: 1,
    borderColor: "rgba(17, 25, 35, 0.08)",
    position: "relative",
  },
  cardTag: {
    position: "absolute",
    top: 16,
    right: 16,
    fontFamily: "RobotoMono_500Medium",
    fontSize: 7,
    color: muted,
  },
  cardIconCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
  },
  cardTitle: {
    fontFamily: "Oswald_700Bold",
    fontSize: 15,
    color: ink,
    marginBottom: 4,
    letterSpacing: 0.3,
  },
  cardDesc: {
    fontFamily: "Inter_400Regular",
    fontSize: 11,
    color: muted,
    lineHeight: 14,
  },
  helmetCard: {
    borderRadius: 24,
    padding: 20,
    borderWidth: 1,
    borderColor: "rgba(244, 67, 54, 0.12)",
    marginTop: 32,
    marginBottom: 16,
  },
  helmetHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 20,
  },
  helmetHeaderLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  helmetIconCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#ff5252",
    alignItems: "center",
    justifyContent: "center",
  },
  helmetTitle: {
    fontFamily: "Oswald_700Bold",
    fontSize: 16,
    color: ink,
    letterSpacing: 0.3,
  },
  helmetSubtitle: {
    fontFamily: "RobotoMono_500Medium",
    fontSize: 10,
    color: muted,
    letterSpacing: 1,
    marginTop: 2,
  },
  statusContainer: {
    justifyContent: "center",
    alignItems: "center",
  },

  statusGlow: {
    position: "absolute",
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: "#18ac4f",
    opacity: 0.18,
  },

  helmetStatusDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: "#098838",
  },
  helmetActionsRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 10,
  },
  helmetActionBtn: {
    flex: 1,
    backgroundColor: "#efefef",
    borderRadius: 20,
    paddingVertical: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  helmetActionText: {
    fontFamily: "RobotoMono_500Medium",
    fontSize: 9,
    color: ink,
    letterSpacing: 0.5,
    marginTop: 2,
  },
  spacer: {
    height: 40,
  },
  routeBannerCard: {
    backgroundColor: "#ffffff",
    borderRadius: 24,
    padding: 20,
    marginTop: 16,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderWidth: 1,
    borderColor: "rgba(17, 25, 35, 0.04)",
    marginBottom: 16,
  },
  routeBannerLeft: {
    flexDirection: "row",
    alignItems: "center",
  },
  routeBannerIconCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "rgba(199, 223, 0, 0.12)",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 16,
  },
  routeBannerTitle: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 15,
    color: ink,
    marginBottom: 4,
  },
  routeBannerDesc: {
    fontFamily: "Inter_400Regular",
    fontSize: 13,
    color: muted,
  },
  routeBannerAction: {
    fontFamily: "RobotoMono_500Medium",
    fontSize: 10,
    color: "#c7df00",
    letterSpacing: 2,
  },
});
