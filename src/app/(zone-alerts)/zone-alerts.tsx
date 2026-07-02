import { Feather, Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import React, { useState, useEffect } from "react";
import {
  Dimensions,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import * as Location from 'expo-location';

const { width } = Dimensions.get("window");

const ink = "#111923";
const muted = "#65707d";
const paper = "#ffffff";
const orange = "#ea580c";
const orangeLight = "#fff0e6";
const orangeBorder = "#fad9c5";
const red = "#dc2626";
const greenDark = "#16a34a";
const kickerGreen = "#b6cc00";
const cardBg = "#f3f1eb";

// Helper to format distance nicely
const formatDist = (meters: number) => {
  if (meters < 1000) return `${Math.round(meters)}m`;
  return `${(meters / 1000).toFixed(1)}km`;
};

// Haversine formula to calculate distance in meters
const getDistance = (lat1: number, lon1: number, lat2: number, lon2: number) => {
  const R = 6371e3;
  const φ1 = lat1 * Math.PI/180;
  const φ2 = lat2 * Math.PI/180;
  const Δφ = (lat2-lat1) * Math.PI/180;
  const Δλ = (lon2-lon1) * Math.PI/180;

  const a = Math.sin(Δφ/2) * Math.sin(Δφ/2) +
          Math.cos(φ1) * Math.cos(φ2) *
          Math.sin(Δλ/2) * Math.sin(Δλ/2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
  return R * c; 
};

export default function ZoneAlertsScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();

  const [speedKmh, setSpeedKmh] = useState(0);
  const [hazards, setHazards] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [currentLoc, setCurrentLoc] = useState<{lat: number, lon: number} | null>(null);

  const fetchOSMData = async (lat: number, lon: number) => {
    try {
      const query = `
        [out:json];
        (
          node["amenity"="school"](around:5000,${lat},${lon});
          node["highway"="speed_camera"](around:5000,${lat},${lon});
          node["barrier"="toll_booth"](around:5000,${lat},${lon});
        );
        out body;
      `;
      const response = await fetch(`https://overpass-api.de/api/interpreter?data=${encodeURIComponent(query)}`);
      const data = await response.json();
      
      const newHazards: any[] = [];
      
      data.elements.forEach((el: any) => {
        const dist = getDistance(lat, lon, el.lat, el.lon);
        let hazard = null;
        
        if (el.tags?.amenity === "school") {
          hazard = { id: el.id, type: "school", title: "School zone", subtitle: el.tags.name || "School nearby", distance: dist, limit: 25, color: orange, icon: "school-outline", bg: "rgba(234, 88, 12, 0.15)", iconFamily: "Ionicons" };
        } else if (el.tags?.highway === "speed_camera") {
          hazard = { id: el.id, type: "camera", title: "Speed camera", subtitle: el.tags.name || "Public speed trap", distance: dist, limit: el.tags.maxspeed ? parseInt(el.tags.maxspeed) : 50, color: kickerGreen, icon: "camera", bg: "rgba(182, 204, 0, 0.2)", iconFamily: "Feather" };
        } else if (el.tags?.barrier === "toll_booth") {
          hazard = { id: el.id, type: "toll", title: "Toll Plaza", subtitle: el.tags.name || "Toll collection point", distance: dist, limit: 30, color: red, icon: "cash", bg: "rgba(220, 38, 38, 0.15)", iconFamily: "Mci" };
        }
        
        if (hazard) newHazards.push(hazard);
      });
      
      // Sort by distance
      newHazards.sort((a, b) => a.distance - b.distance);
      setHazards(newHazards);
      setIsLoading(false);
    } catch (err) {
      console.warn("Overpass API failed:", err);
      setIsLoading(false);
    }
  };

  useEffect(() => {
    let sub: Location.LocationSubscription;
    (async () => {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') return;

      const loc = await Location.getCurrentPositionAsync({});
      setCurrentLoc({ lat: loc.coords.latitude, lon: loc.coords.longitude });
      await fetchOSMData(loc.coords.latitude, loc.coords.longitude);

      sub = await Location.watchPositionAsync(
        {
          accuracy: Location.Accuracy.High,
          timeInterval: 1000,
          distanceInterval: 1,
        },
        (loc) => {
          const currentSpeedMs = loc.coords.speed && loc.coords.speed > 0 ? loc.coords.speed : 0;
          setSpeedKmh(Math.round(currentSpeedMs * 3.6));
        }
      );
    })();
    return () => {
      if (sub) sub.remove();
    };
  }, []);

  const activeHazard = hazards[0];
  const isActive = activeHazard && activeHazard.distance < 600;

  const renderIcon = (h: any, size: number) => {
    if (h.iconFamily === "Feather") return <Feather name={h.icon as any} size={size} color={h.color} />;
    if (h.iconFamily === "Mci") return <MaterialCommunityIcons name={h.icon as any} size={size} color={h.color} />;
    return <Ionicons name={h.icon as any} size={size} color={h.color} />;
  };

  return (
    <View style={styles.container}>
      <LinearGradient
        colors={["#faeada", "#ffffff"]}
        start={{ x: 0, y: 0 }}
        end={{ x: 0, y: 0.3 }}
        style={StyleSheet.absoluteFill}
      />
      
      <ScrollView
        contentContainerStyle={[styles.scrollContent, { paddingTop: insets.top + 20 }]}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={styles.header}>
          <Pressable
            style={styles.backButton}
            onPress={() => router.back()}
          >
            <Feather name="arrow-left" size={20} color={ink} />
          </Pressable>
          <Text style={styles.logoText}>RIDR</Text>
        </View>

        {/* Hero Section */}
        <View style={styles.heroSection}>
          <Text style={styles.kicker}>ROAD · ZONES</Text>
          <Text style={styles.title}>HEADS UP, SLOW DOWN.</Text>
          <Text style={styles.subtitle}>
            Schools, accident-prone stretches and checking points — flagged before you reach them.
          </Text>
        </View>

        {/* Active Alert Card (Dynamic) */}
        {isActive ? (
          <View style={[styles.alertCard, { backgroundColor: `${activeHazard.color}15`, borderColor: `${activeHazard.color}30` }]}>
            <View style={styles.alertMainRow}>
              <View style={[styles.alertIconCircle, { backgroundColor: `${activeHazard.color}25` }]}>
                {renderIcon(activeHazard, 20)}
              </View>
              <View style={styles.alertTextContainer}>
                <Text style={styles.alertTitle}>{activeHazard.title.toUpperCase()} · {formatDist(activeHazard.distance).toUpperCase()}</Text>
                <Text style={styles.alertDesc}>{activeHazard.limit ? `Limit ${activeHazard.limit} km/h` : activeHazard.subtitle}</Text>
              </View>
              {activeHazard.limit && <Text style={[styles.alertValue, { color: activeHazard.color }]}>{activeHazard.limit}</Text>}
            </View>
          </View>
        ) : (
          <View style={[styles.alertCard, { backgroundColor: cardBg, borderColor: 'transparent' }]}>
            <Text style={{ fontFamily: "RobotoMono_500Medium", color: muted, fontSize: 13, textAlign: 'center' }}>
              No immediate hazards ahead.
            </Text>
          </View>
        )}

        {/* Stats Row */}
        <View style={styles.statsRow}>
          <View style={styles.statCard}>
            <Text style={[styles.statBigText, { color: kickerGreen }]}>{speedKmh}</Text>
            <Text style={styles.statLabel}>KM/H</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={[styles.statBigText, { color: activeHazard?.limit ? orange : muted }]}>{activeHazard?.limit || "--"}</Text>
            <Text style={styles.statLabel}>LIMIT</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={[styles.statBigText, { color: activeHazard?.limit && speedKmh > activeHazard.limit ? red : ink }]}>
              {activeHazard?.limit ? speedKmh - activeHazard.limit : "--"}
            </Text>
            <Text style={styles.statLabel}>OVER/UNDER</Text>
          </View>
        </View>

        {/* Ahead on Route Card */}
        <View style={styles.aheadCard}>
          <Text style={[styles.cardHeaderSmall, { marginBottom: 20 }]}>AHEAD ON ROUTE</Text>

          {isLoading ? (
            <View style={{ paddingVertical: 40, alignItems: 'center' }}>
               <Text style={{ fontFamily: "Inter_500Medium", color: muted, marginTop: 10 }}>Scanning 5km radius...</Text>
            </View>
          ) : hazards.length === 0 ? (
            <View style={{ paddingVertical: 30, alignItems: 'center' }}>
              <Ionicons name="checkmark-circle-outline" size={32} color={greenDark} style={{ marginBottom: 10 }} />
              <Text style={{ fontFamily: "Inter_500Medium", color: ink, fontSize: 16 }}>Clear Route</Text>
              <Text style={{ fontFamily: "Inter_400Regular", color: muted, fontSize: 14, marginTop: 4, textAlign: 'center' }}>
                No schools, cameras, or tolls found within 5km.
              </Text>
            </View>
          ) : (
            hazards.map((h, idx) => (
              <View key={h.id} style={[styles.aheadRow, idx === hazards.length - 1 && { marginBottom: 0 }]}>
                <View style={[styles.aheadIconCircle, { backgroundColor: h.bg }]}>
                  {renderIcon(h, 18)}
                </View>
                <View style={styles.aheadTextContainer}>
                  <Text style={styles.aheadTitle}>{h.title}</Text>
                  <Text style={styles.aheadSubtitle}>{h.subtitle}</Text>
                </View>
                <Text style={[styles.aheadValue, { color: h.color }]}>{formatDist(h.distance)}</Text>
              </View>
            ))
          )}
        </View>

        {/* This Week Card */}
        <View style={styles.weekCard}>
          <Text style={[styles.cardHeaderSmall, { marginBottom: 20 }]}>THIS WEEK</Text>
          <View style={styles.weekRow}>
            <Text style={styles.weekTitle}>Speeding events</Text>
            <Text style={[styles.weekValue, { color: orange }]}>3</Text>
          </View>
          <View style={styles.weekRow}>
            <Text style={styles.weekTitle}>School zones respected</Text>
            <Text style={[styles.weekValue, { color: greenDark }]}>12/12</Text>
          </View>
          <View style={[styles.weekRow, { marginBottom: 0 }]}>
            <Text style={styles.weekTitle}>Alerts received</Text>
            <Text style={[styles.weekValue, { color: ink }]}>47</Text>
          </View>
        </View>

        <View style={{ height: 40 }} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: paper,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingBottom: 40,
  },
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
  },
  logoText: {
    fontFamily: "RobotoMono_500Medium",
    fontSize: 14,
    color: muted,
    letterSpacing: 2,
  },
  heroSection: {
    marginBottom: 32,
  },
  kicker: {
    fontFamily: "RobotoMono_500Medium",
    fontSize: 12,
    color: kickerGreen,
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
  alertCard: {
    backgroundColor: orangeLight,
    borderRadius: 32,
    padding: 24,
    marginBottom: 24,
    borderWidth: 1,
    borderColor: orangeBorder,
  },
  alertMainRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  alertIconCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: "rgba(234, 88, 12, 0.15)",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 16,
  },
  alertTextContainer: {
    flex: 1,
  },
  alertTitle: {
    fontFamily: "Oswald_700Bold",
    fontSize: 18,
    color: orange,
    textTransform: "uppercase",
    letterSpacing: 0.5,
    marginBottom: 4,
  },
  alertDesc: {
    fontFamily: "Inter_400Regular",
    fontSize: 13,
    color: muted,
  },
  alertValue: {
    fontFamily: "Oswald_700Bold",
    fontSize: 42,
    color: orange,
    marginLeft: 16,
  },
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
    marginBottom: 8,
  },
  statLabel: {
    fontFamily: "RobotoMono_500Medium",
    fontSize: 10,
    color: muted,
    letterSpacing: 1,
  },
  cardHeaderSmall: {
    fontFamily: "RobotoMono_500Medium",
    fontSize: 11,
    color: muted,
    letterSpacing: 2,
  },
  aheadCard: {
    backgroundColor: paper,
    borderRadius: 24,
    padding: 24,
    marginBottom: 24,
    borderWidth: 1,
    borderColor: "rgba(17, 25, 35, 0.08)",
  },
  aheadRow: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: cardBg,
    padding: 16,
    borderRadius: 20,
    marginBottom: 12,
  },
  aheadIconCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 16,
  },
  aheadTextContainer: {
    flex: 1,
  },
  aheadTitle: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 14,
    color: ink,
    marginBottom: 4,
  },
  aheadSubtitle: {
    fontFamily: "Inter_400Regular",
    fontSize: 13,
    color: muted,
  },
  aheadValue: {
    fontFamily: "RobotoMono_500Medium",
    fontSize: 12,
    color: ink,
  },
  weekCard: {
    backgroundColor: paper,
    borderRadius: 24,
    padding: 24,
    marginBottom: 24,
    borderWidth: 1,
    borderColor: "rgba(17, 25, 35, 0.08)",
  },
  weekRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: cardBg,
    padding: 16,
    borderRadius: 16,
    marginBottom: 12,
  },
  weekTitle: {
    fontFamily: "Inter_400Regular",
    fontSize: 15,
    color: muted,
  },
  weekValue: {
    fontFamily: "RobotoMono_500Medium",
    fontSize: 14,
  },
});
