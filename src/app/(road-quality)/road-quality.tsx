import { Feather } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import React, { useState, useEffect } from "react";
import {
  Animated,
  Dimensions,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import MapView, { Polyline, Marker, PROVIDER_DEFAULT } from "react-native-maps";
import { useRoadQuality, type RoadClass } from "../../hooks/useRoadQuality";
import { useRoute } from "../../context/RouteContext";
import { useLocation } from "../../context/LocationContext";

const { width } = Dimensions.get("window");

const ink = "#111923";
const muted = "#65707d";
const paper = "#ffffff";
const red = "#ef4444";
const orange = "#f97316";
const green = "#10b981";
const greenKicker = "#b6cc00";
const cardBg = "#f3f1eb";



const mapStyle = [
  {
    featureType: "all",
    elementType: "all",
    stylers: [{ saturation: -100 }, { lightness: 40 }],
  },
];

// ── colour helpers ────────────────────────────────────────────────────────────

function classColor(c: RoadClass) {
  if (c === "dangerous") return red;
  if (c === "bumpy") return orange;
  return green;
}

function classLabel(c: RoadClass) {
  if (c === "dangerous") return "⚠ DANGEROUS";
  if (c === "bumpy") return "~ BUMPY";
  return "✓ SMOOTH";
}

// ── component ─────────────────────────────────────────────────────────────────

export default function RoadQualityScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();

  const [sensorActive, setSensorActive] = useState(true);
  const [autoContribute, setAutoContribute] = useState(true);

  const { stats, availability, reset } = useRoadQuality(
    sensorActive,
    autoContribute
  );

  const { route, routeCoords } = useRoute();
  const { location, currentCity: startCity } = useLocation();
  const startLat = location?.coords.latitude || 18.5204;
  const startLng = location?.coords.longitude || 73.8567;

  return (
    <View style={styles.container}>
      <LinearGradient
        colors={["#fae5e3", "#ffffff"]}
        start={{ x: 0, y: 0 }}
        end={{ x: 0, y: 0.3 }}
        style={StyleSheet.absoluteFill}
      />

      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          { paddingTop: insets.top + 20 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={styles.header}>
          <Pressable style={styles.backButton} onPress={() => router.back()}>
            <Feather name="arrow-left" size={20} color={ink} />
          </Pressable>
          <Text style={styles.logoText}>RIDR</Text>
        </View>

        {/* Hero */}
        <View style={styles.heroSection}>
          <Text style={styles.kicker}>MAP · ROAD QUALITY</Text>
          <Text style={styles.title}>KNOW THE ROAD FIRST.</Text>
          <Text style={styles.subtitle}>
            Your phone's sensors quietly score every km — smooth, bumpy or
            dangerous.
          </Text>
        </View>

        {/* Route Planning Banner */}
        {!route.destination ? (
          <View style={styles.planBannerCard}>
            <View style={styles.planBannerRow}>
              <View style={styles.planBannerLeft}>
                <View style={styles.pinCircle}>
                  <Feather name="map-pin" size={16} color="#c7df00" />
                </View>
                <Text style={styles.planBannerText}>
                  No route set — pick a destination for route-specific data.
                </Text>
              </View>
              <Pressable
                style={styles.planButton}
                onPress={() => router.push("/(tabs)/map" as any)}
              >
                <Text style={styles.planButtonText}>PLAN</Text>
              </Pressable>
            </View>
          </View>
        ) : (
          <Pressable
            style={styles.activeRouteCard}
            onPress={() => router.push("/(tabs)/map" as any)}
          >
            <View style={styles.planBannerRow}>
              <View style={styles.planBannerLeft}>
                <View style={[styles.pinCircle, { backgroundColor: "rgba(199, 223, 0, 0.12)" }]}>
                  <Feather name="map-pin" size={16} color="#839400" />
                </View>
                <Text style={styles.activeRouteText}>
                  {(() => {
                    return `${startCity} → ${route.destination}`;
                  })()}
                </Text>
              </View>
              <Pressable
                style={styles.clearRouteButton}
                onPress={() => router.push("/(tabs)/map" as any)}
              >
                <Feather name="edit-2" size={16} color={muted} />
              </Pressable>
            </View>
          </Pressable>
        )}

        {/* Map Card & Score Card (Only show if route is set) */}
        {route.destination && (
          <>
            <View style={styles.mapCard}>
              <MapView
                provider={PROVIDER_DEFAULT}
                style={{ ...StyleSheet.absoluteFill as any, borderRadius: 24 }}
                initialRegion={{
                  latitude: startLat,
                  longitude: startLng,
                  latitudeDelta: 0.015,
                  longitudeDelta: 0.015,
                }}
                showsUserLocation={false}
                scrollEnabled={false}
                zoomEnabled={false}
                pitchEnabled={false}
                rotateEnabled={false}
                customMapStyle={mapStyle}
              >
                {/* Rider Icon Marker */}
                <Marker
                  coordinate={{
                    latitude: startLat,
                    longitude: startLng,
                  }}
                  anchor={{ x: 0.5, y: 0.5 }}
                >
                  <View style={styles.riderMarkerOuter}>
                    <View style={styles.riderMarkerInner}>
                      <Feather name="navigation" size={14} color={paper} style={{ transform: [{ rotate: "45deg" }] }} />
                    </View>
                  </View>
                </Marker>

                <Polyline
                coordinates={routeCoords.length > 0 ? routeCoords : [
                  { latitude: startLat, longitude: startLng },
                  { latitude: route.latitude as number, longitude: route.longitude as number },
                ]}
                strokeColor={green}
                strokeWidth={5}
                lineCap="round"
                lineJoin="round"
              />
              </MapView>
              <View style={styles.mapPill}>
                <Text style={styles.mapPillText} numberOfLines={1}>
                  TO {route.destination.toUpperCase()}
                </Text>
              </View>
            </View>

            {/* Route Quality Score Card */}
            <View style={styles.scoreCard}>
              <Text style={[styles.cardHeaderSmall, { marginBottom: 20 }]}>
                ROUTE QUALITY SCORE
              </Text>

              <View style={styles.scoreHeaderRow}>
                <Text style={styles.hugeScoreText}>{stats.grade}</Text>
                <Text style={styles.scoreDescText}>
                  · {stats.kmAnalysed} km analysed
                </Text>
              </View>

              {/* Smooth */}
              <View style={styles.metricRow}>
                <View style={styles.metricHeader}>
                  <Text style={styles.metricTitle}>Smooth</Text>
                  <Text style={styles.metricValue}>{stats.smoothPct}%</Text>
                </View>
                <View style={styles.progressTrack}>
                  <View
                    style={[
                      styles.progressFill,
                      {
                        width: `${stats.smoothPct}%` as any,
                        backgroundColor: green,
                      },
                    ]}
                  />
                </View>
              </View>

              {/* Bumpy */}
              <View style={styles.metricRow}>
                <View style={styles.metricHeader}>
                  <Text style={styles.metricTitle}>Bumpy</Text>
                  <Text style={styles.metricValue}>{stats.bumpyPct}%</Text>
                </View>
                <View style={styles.progressTrack}>
                  <View
                    style={[
                      styles.progressFill,
                      {
                        width: `${stats.bumpyPct}%` as any,
                        backgroundColor: orange,
                      },
                    ]}
                  />
                </View>
              </View>

              {/* Dangerous */}
              <View style={[styles.metricRow, { marginBottom: 0 }]}>
                <View style={styles.metricHeader}>
                  <Text style={styles.metricTitle}>Dangerous</Text>
                  <Text style={styles.metricValue}>{stats.dangerousPct}%</Text>
                </View>
                <View style={styles.progressTrack}>
                  <View
                    style={[
                      styles.progressFill,
                      {
                        width: `${stats.dangerousPct}%` as any,
                        backgroundColor: red,
                      },
                    ]}
                  />
                </View>
              </View>
            </View>
          </>
        )}



        {/* Stats Row */}
        <View style={styles.statsRow}>
          <View style={styles.statCard}>
            <Text style={[styles.statBigText, { color: greenKicker }]}>
              {stats.roadsScored}
            </Text>
            <Text style={styles.statLabel}>ROADS SCORED</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statBigText}>
              {stats.dataPoints >= 1000
                ? `${(stats.dataPoints / 1000).toFixed(1)}K`
                : stats.dataPoints}
            </Text>
            <Text style={styles.statLabel}>DATA PTS</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={[styles.statBigText, { color: green }]}>
              {stats.bestStretch}
            </Text>
            <Text style={styles.statLabel}>BEST STRETCH</Text>
          </View>
        </View>

        {/* Sensor Status Card */}
        <View style={styles.sensorCard}>
          <Text style={[styles.cardHeaderSmall, { marginBottom: 20 }]}>
            SENSOR STATUS
          </Text>

          <SensorRow
            label="Accelerometer"
            ok={availability.accelerometer}
          />
          <SensorRow
            label="Gyroscope"
            ok={availability.gyroscope}
          />
          <SensorRow
            label="GPS"
            ok={availability.gps}
          />

          <View style={{ marginBottom: -10 }}>
            <SensorRow
              label="Auto-contribution"
              ok={autoContribute}
            />
          </View>
        </View>

        {/* How it works info card */}
        <View style={styles.infoCard}>
          <Text style={styles.infoTitle}>HOW IT WORKS</Text>
          <InfoRow
            icon="zap"
            label="Accelerometer"
            desc="Detects sudden vertical spikes from potholes & bumps"
          />
          <InfoRow
            icon="rotate-cw"
            label="Gyroscope"
            desc="Measures tilt & vibration on uneven gravel roads"
          />
          <InfoRow
            icon="map-pin"
            label="GPS"
            desc="Tags every reading with exact lat/lng & speed"
          />
          <InfoRow
            icon="upload-cloud"
            label="Auto-Contribution"
            desc="Bumpy & dangerous segments uploaded to community map"
          />

          <View style={styles.thresholdBox}>
            <Text style={styles.thresholdTitle}>CLASSIFICATION THRESHOLDS</Text>
            <View style={styles.thresholdRow}>
              <View style={[styles.thresholdDot, { backgroundColor: green }]} />
              <Text style={styles.thresholdText}>
                Smooth — Accel {"<"} 1.5g · Gyro {"<"} 1.0
              </Text>
            </View>
            <View style={styles.thresholdRow}>
              <View
                style={[styles.thresholdDot, { backgroundColor: orange }]}
              />
              <Text style={styles.thresholdText}>
                Bumpy — Accel 1.5–3.5g · Gyro 1.0–2.5
              </Text>
            </View>
            <View style={styles.thresholdRow}>
              <View style={[styles.thresholdDot, { backgroundColor: red }]} />
              <Text style={styles.thresholdText}>
                Dangerous — Accel {">"} 3.5g · Gyro {">"} 2.5
              </Text>
            </View>
          </View>
        </View>

        <View style={{ height: 40 }} />
      </ScrollView>
    </View>
  );
}

// ── Sub-components ────────────────────────────────────────────────────────────

function SensorRow({ label, ok }: { label: string; ok: boolean }) {
  return (
    <View style={styles.sensorRow}>
      <Text style={styles.sensorTitle}>{label}</Text>
      <Feather
        name={ok ? "check-circle" : "x-circle"}
        size={16}
        color={ok ? green : red}
      />
    </View>
  );
}

function InfoRow({
  icon,
  label,
  desc,
}: {
  icon: string;
  label: string;
  desc: string;
}) {
  return (
    <View style={styles.infoRow}>
      <View style={styles.infoIconWrap}>
        <Feather name={icon as any} size={16} color={greenKicker} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={styles.infoRowLabel}>{label}</Text>
        <Text style={styles.infoRowDesc}>{desc}</Text>
      </View>
    </View>
  );
}

// ── Styles ────────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: paper },
  scrollContent: { paddingHorizontal: 20, paddingBottom: 40 },

  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 32,
  },
  backButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: paper,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: ink,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
    borderWidth: 1,
    borderColor: "rgba(17, 25, 35, 0.04)",
  },
  logoText: {
    fontFamily: "RobotoMono_500Medium",
    fontSize: 14,
    color: muted,
    letterSpacing: 2,
  },

  heroSection: { marginBottom: 24 },
  kicker: {
    fontFamily: "RobotoMono_500Medium",
    fontSize: 12,
    color: greenKicker,
    letterSpacing: 4,
    marginBottom: 8,
  },
  title: {
    fontFamily: "Oswald_700Bold",
    fontSize: 42,
    color: ink,
    textTransform: "uppercase",
    lineHeight: 46,
    marginBottom: 16,
  },
  subtitle: {
    fontFamily: "Inter_400Regular",
    fontSize: 15,
    color: muted,
    lineHeight: 22,
    paddingRight: 10,
  },

  // Plan Banner Styles
  planBannerCard: {
    backgroundColor: paper,
    borderRadius: 20,
    padding: 16,
    marginBottom: 24,
    borderWidth: 1.5,
    borderColor: "rgba(199, 223, 0, 0.4)",
    borderStyle: "dashed",
  },
  planBannerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  planBannerLeft: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
    paddingRight: 8,
  },
  pinCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "#f4f5f0",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },
  planBannerText: {
    fontFamily: "Inter_500Medium",
    fontSize: 13,
    color: ink,
    lineHeight: 18,
    flex: 1,
  },
  planButton: {
    backgroundColor: "rgba(199, 223, 0, 0.12)",
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 16,
  },
  planButtonText: {
    fontFamily: "RobotoMono_500Medium",
    fontSize: 12,
    color: "#839400",
    letterSpacing: 1,
  },
  activeRouteCard: {
    backgroundColor: "rgba(199, 223, 0, 0.05)",
    borderRadius: 20,
    padding: 16,
    marginBottom: 24,
    borderWidth: 1.5,
    borderColor: "rgba(199, 223, 0, 0.4)",
  },
  activeRouteText: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 14,
    color: ink,
    flex: 1,
  },
  clearRouteButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
  },

  // Live toggle
  liveToggleCard: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: paper,
    borderRadius: 20,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: "rgba(17, 25, 35, 0.08)",
    shadowColor: ink,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 2,
  },
  liveToggleLeft: { flexDirection: "row", alignItems: "center", gap: 12 },
  liveDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  liveToggleTitle: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 14,
    color: ink,
    marginBottom: 2,
  },
  liveToggleSub: {
    fontFamily: "Inter_400Regular",
    fontSize: 12,
    color: muted,
  },

  // Live reading badge
  liveReadingCard: {
    borderRadius: 20,
    borderWidth: 2,
    padding: 16,
    marginBottom: 16,
    backgroundColor: paper,
  },
  liveReadingLabel: {
    fontFamily: "RobotoMono_500Medium",
    fontSize: 11,
    letterSpacing: 2,
    marginBottom: 12,
  },
  liveReadingRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-around",
  },
  liveReadingItem: { alignItems: "center" },
  liveReadingVal: {
    fontFamily: "Oswald_700Bold",
    fontSize: 24,
    color: ink,
  },
  liveReadingKey: {
    fontFamily: "RobotoMono_500Medium",
    fontSize: 9,
    color: muted,
    letterSpacing: 1,
    marginTop: 2,
  },
  liveReadingDivider: {
    width: 1,
    height: 32,
    backgroundColor: "rgba(17,25,35,0.08)",
  },

  // Map
  mapCard: {
    height: 240,
    borderRadius: 24,
    marginBottom: 24,
    borderWidth: 1,
    borderColor: "rgba(17, 25, 35, 0.08)",
    backgroundColor: cardBg,
    overflow: "hidden",
  },
  mapPill: {
    position: "absolute",
    top: 20,
    left: 20,
    backgroundColor: paper,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    shadowColor: ink,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 4,
  },
  mapPillText: {
    fontFamily: "RobotoMono_500Medium",
    fontSize: 12,
    color: ink,
    letterSpacing: 1,
  },
  riderMarkerOuter: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: "rgba(16, 185, 129, 0.2)",
    alignItems: "center",
    justifyContent: "center",
  },
  riderMarkerInner: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: green,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: paper,
  },

  // Score card
  scoreCard: {
    backgroundColor: paper,
    borderRadius: 24,
    padding: 24,
    marginBottom: 24,
    borderWidth: 1,
    borderColor: "rgba(17, 25, 35, 0.08)",
  },
  cardHeaderSmall: {
    fontFamily: "RobotoMono_500Medium",
    fontSize: 11,
    color: muted,
    letterSpacing: 2,
  },
  scoreHeaderRow: {
    flexDirection: "row",
    alignItems: "flex-end",
    marginBottom: 32,
  },
  hugeScoreText: {
    fontFamily: "Oswald_700Bold",
    fontSize: 64,
    color: red,
    lineHeight: 70,
  },
  scoreDescText: {
    fontFamily: "Inter_400Regular",
    fontSize: 15,
    color: muted,
    marginBottom: 16,
    marginLeft: 8,
  },
  metricRow: { marginBottom: 20 },
  metricHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  metricTitle: {
    fontFamily: "Inter_400Regular",
    fontSize: 13,
    color: muted,
  },
  metricValue: {
    fontFamily: "RobotoMono_500Medium",
    fontSize: 12,
    color: ink,
  },
  progressTrack: {
    height: 6,
    backgroundColor: "#f0f0f0",
    borderRadius: 3,
    overflow: "hidden",
  },
  progressFill: { height: "100%", borderRadius: 3 },

  // Stats
  statsRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 24,
  },
  statCard: {
    flex: 1,
    backgroundColor: cardBg,
    borderRadius: 20,
    padding: 20,
    marginHorizontal: 4,
    alignItems: "flex-start",
  },
  statBigText: {
    fontFamily: "Oswald_700Bold",
    fontSize: 30,
    color: ink,
    marginBottom: 8,
  },
  statLabel: {
    fontFamily: "RobotoMono_500Medium",
    fontSize: 10,
    color: muted,
    letterSpacing: 1,
  },

  // Sensor card
  sensorCard: {
    backgroundColor: paper,
    borderRadius: 24,
    padding: 24,
    marginBottom: 24,
    borderWidth: 1,
    borderColor: "rgba(17, 25, 35, 0.08)",
  },
  sensorRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: cardBg,
    padding: 16,
    borderRadius: 20,
    marginBottom: 12,
  },
  sensorTitle: {
    fontFamily: "Inter_400Regular",
    fontSize: 14,
    color: ink,
  },

  // Info card
  infoCard: {
    backgroundColor: paper,
    borderRadius: 24,
    padding: 24,
    marginBottom: 24,
    borderWidth: 1,
    borderColor: "rgba(17, 25, 35, 0.08)",
  },
  infoTitle: {
    fontFamily: "RobotoMono_500Medium",
    fontSize: 11,
    color: muted,
    letterSpacing: 2,
    marginBottom: 20,
  },
  infoRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    marginBottom: 16,
    gap: 12,
  },
  infoIconWrap: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: "rgba(182, 204, 0, 0.12)",
    alignItems: "center",
    justifyContent: "center",
  },
  infoRowLabel: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 13,
    color: ink,
    marginBottom: 2,
  },
  infoRowDesc: {
    fontFamily: "Inter_400Regular",
    fontSize: 12,
    color: muted,
    lineHeight: 17,
  },
  thresholdBox: {
    backgroundColor: cardBg,
    borderRadius: 16,
    padding: 16,
    marginTop: 8,
  },
  thresholdTitle: {
    fontFamily: "RobotoMono_500Medium",
    fontSize: 10,
    color: muted,
    letterSpacing: 1.5,
    marginBottom: 12,
  },
  thresholdRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 8,
    gap: 10,
  },
  thresholdDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  thresholdText: {
    fontFamily: "Inter_400Regular",
    fontSize: 12,
    color: ink,
  },
});
