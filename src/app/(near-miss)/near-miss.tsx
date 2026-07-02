import React, { useEffect, useState, useMemo } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Location from 'expo-location';
import { Feather, MaterialCommunityIcons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import {
  Dimensions,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import MapView, { Marker, PROVIDER_DEFAULT } from "react-native-maps";

const { width } = Dimensions.get("window");

const ink = "#111923";
const muted = "#65707d";
const paper = "#ffffff";
const orange = "#f97316";
const orangeDark = "#ea580c";
const red = "#dc2626";
const cardBg = "#f3f1eb";
const kickerGreen = "#b6cc00";

// A dot with a glowing drop shadow for the map markers
const GlowingDot = ({ size = 12 }: { size?: number }) => (
  <View style={styles.dotContainer}>
    <View style={styles.dotGlow} />
    <View style={[styles.dotCore, { width: size, height: size, borderRadius: size / 2 }]} />
  </View>
);

export default function NearMissScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  
  const [events, setEvents] = useState<any[]>([]);
  const [initialRegion, setInitialRegion] = useState({
    latitude: 19.065,
    longitude: 72.836,
    latitudeDelta: 0.05,
    longitudeDelta: 0.05,
  });
  const [mapReady, setMapReady] = useState(false);
  const [currentArea, setCurrentArea] = useState("YOUR AREA");

  useEffect(() => {
    const loadData = async () => {
      try {
        const stored = await AsyncStorage.getItem('@near_misses');
        let loadedEvents = [];
        if (stored) {
          loadedEvents = JSON.parse(stored);
          setEvents(loadedEvents);
        }
        
        let targetLat = 19.065;
        let targetLng = 72.836;

        if (loadedEvents.length > 0) {
          targetLat = loadedEvents[0].lat;
          targetLng = loadedEvents[0].lng;
        } else {
          // If no events, try to center on user
          const { status } = await Location.requestForegroundPermissionsAsync();
          if (status === 'granted') {
            const loc = await Location.getLastKnownPositionAsync();
            if (loc) {
              targetLat = loc.coords.latitude;
              targetLng = loc.coords.longitude;
            }
          }
        }

        setInitialRegion({
          latitude: targetLat,
          longitude: targetLng,
          latitudeDelta: 0.05,
          longitudeDelta: 0.05,
        });

        // Try to reverse geocode the area name!
        try {
          const geocode = await Location.reverseGeocodeAsync({
            latitude: targetLat,
            longitude: targetLng
          });
          if (geocode && geocode.length > 0) {
            const area = geocode[0].district || geocode[0].city || geocode[0].subregion;
            if (area) setCurrentArea(area.toUpperCase());
          }
        } catch (geoError) {
          console.warn("Reverse geocode failed:", geoError);
        }

      } catch (e) {
        console.error(e);
      } finally {
        setMapReady(true);
      }
    };
    loadData();
  }, []);

  const stats = useMemo(() => {
    const brakes = events.filter(e => e.type === 'Hard Brake').length;
    const swerves = events.filter(e => e.type === 'Swerve').length;
    return { total: events.length, brakes, swerves };
  }, [events]);

  const recentEvents = useMemo(() => {
    return events.slice(0, 5); // top 5 most recent
  }, [events]);

  const formatTime = (isoString: string) => {
    const date = new Date(isoString);
    const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const h = date.getHours().toString().padStart(2, '0');
    const m = date.getMinutes().toString().padStart(2, '0');
    return `${days[date.getDay()]} · ${h}:${m}`;
  };

  if (!mapReady) return null;

  return (
    <View style={styles.container}>
      <LinearGradient
        colors={["#fde4eb", "#ffffff"]}
        start={{ x: 0, y: 0 }}
        end={{ x: 0, y: 0.4 }}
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
          <Text style={styles.kicker}>SAFETY · NEAR-MISS</Text>
          <Text style={styles.title}>{stats.total} CLOSE CALLS.</Text>
          <Text style={styles.subtitle}>
            We catch the moments that almost became accidents — so you can spot the patterns.
          </Text>
        </View>

        {/* Live Map Card */}
        <View style={styles.mapCard}>
          <MapView
            provider={PROVIDER_DEFAULT}
            style={StyleSheet.absoluteFill}
            initialRegion={initialRegion}
            showsUserLocation={true}
            showsCompass={false}
            scrollEnabled={false}
            zoomEnabled={false}
          >
            {events.map((e, idx) => (
              <Marker key={e.id || idx} coordinate={{ latitude: e.lat, longitude: e.lng }}>
                <GlowingDot size={12} />
              </Marker>
            ))}
          </MapView>
          
          <View style={styles.mapPill}>
            <Text style={styles.mapPillText}>{currentArea} · LAST 30D</Text>
          </View>
        </View>

        {/* Stats Row */}
        <View style={styles.statsRow}>
          <View style={styles.statCard}>
            <Text style={[styles.statBigText, { color: red }]}>{stats.total}</Text>
            <Text style={styles.statLabel}>THIS MONTH</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={[styles.statBigText, { color: orangeDark }]}>{stats.brakes}</Text>
            <Text style={styles.statLabel}>SUDDEN BRAKES</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={[styles.statBigText, { color: orangeDark }]}>{stats.swerves}</Text>
            <Text style={styles.statLabel}>SWERVES</Text>
          </View>
        </View>

        {/* Hot Zones Card */}
        <View style={styles.zonesCard}>
          <View style={styles.zonesHeader}>
            <Text style={styles.cardHeaderSmall}>HOT ZONES</Text>
            <View style={{ flexDirection: "row", alignItems: "center" }}>
              <Feather name="trending-down" size={14} color="#16a34a" style={{ marginRight: 4 }} />
              <Text style={styles.trendPercentage}>-22%</Text>
            </View>
          </View>

          {stats.total > 0 ? (
            <View style={styles.zoneRow}>
              <View style={[styles.zoneIconCircle, { backgroundColor: "rgba(220, 38, 38, 0.15)" }]}>
                <MaterialCommunityIcons name="shield-alert-outline" size={18} color={red} />
              </View>
              <View style={styles.zoneTextContainer}>
                <Text style={styles.zoneTitle}>Recent Activity Zone</Text>
                <Text style={styles.zoneSubtitle}>{stats.total} close calls detected</Text>
              </View>
              <Text style={[styles.zoneSeverity, { color: red }]}>HIGH</Text>
            </View>
          ) : (
            <Text style={{ fontFamily: "RobotoMono_500Medium", color: muted, fontSize: 13, marginTop: 10 }}>
              No hot zones detected yet. Ride safely!
            </Text>
          )}
        </View>

        {/* Most Recent Card */}
        <View style={styles.recentCard}>
          <Text style={[styles.cardHeaderSmall, { marginBottom: 20 }]}>MOST RECENT</Text>

          {recentEvents.length === 0 && (
            <Text style={{ fontFamily: "RobotoMono_500Medium", color: muted, fontSize: 13 }}>
              No close calls logged yet. Go record a ride!
            </Text>
          )}

          {recentEvents.map(e => (
            <View key={e.id} style={styles.recentRow}>
              <Text style={styles.recentTime}>{formatTime(e.time)}</Text>
              <Text style={styles.recentDesc}>{e.desc}</Text>
            </View>
          ))}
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
  mapCard: {
    backgroundColor: "#f7f6f2", // Light greyish-beige for map
    borderRadius: 24,
    height: 240,
    marginBottom: 24,
    borderWidth: 1,
    borderColor: "rgba(17, 25, 35, 0.08)",
    overflow: "hidden",
    position: "relative",
  },
  mapPill: {
    position: "absolute",
    top: 20,
    left: 20,
    backgroundColor: paper,
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 8,
    shadowColor: ink,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  mapPillText: {
    fontFamily: "RobotoMono_500Medium",
    fontSize: 10,
    color: ink,
    letterSpacing: 1,
  },
  dotContainer: {
    alignItems: "center",
    justifyContent: "center",
    width: 60,
    height: 60,
  },
  dotGlow: {
    position: "absolute",
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(220, 38, 38, 0.4)",
    shadowColor: red,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 1,
    shadowRadius: 15,
    elevation: 5,
  },
  dotCore: {
    backgroundColor: red,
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
    fontSize: 32,
    marginBottom: 8,
  },
  statLabel: {
    fontFamily: "RobotoMono_500Medium",
    fontSize: 10,
    color: muted,
    letterSpacing: 1,
  },
  zonesCard: {
    backgroundColor: paper,
    borderRadius: 24,
    padding: 24,
    marginBottom: 24,
    borderWidth: 1,
    borderColor: "rgba(17, 25, 35, 0.08)",
  },
  zonesHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 20,
  },
  trendPercentage: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 13,
    color: "#16a34a",
  },
  cardHeaderSmall: {
    fontFamily: "RobotoMono_500Medium",
    fontSize: 11,
    color: muted,
    letterSpacing: 2,
  },
  zoneRow: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: cardBg,
    padding: 16,
    borderRadius: 16,
    marginBottom: 12,
  },
  zoneIconCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 16,
  },
  zoneTextContainer: {
    flex: 1,
  },
  zoneTitle: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 14,
    color: ink,
    marginBottom: 4,
  },
  zoneSubtitle: {
    fontFamily: "Inter_400Regular",
    fontSize: 13,
    color: muted,
  },
  zoneSeverity: {
    fontFamily: "RobotoMono_500Medium",
    fontSize: 11,
    letterSpacing: 1,
  },
  recentCard: {
    backgroundColor: paper,
    borderRadius: 24,
    padding: 24,
    marginBottom: 24,
    borderWidth: 1,
    borderColor: "rgba(17, 25, 35, 0.08)",
  },
  recentRow: {
    backgroundColor: cardBg,
    padding: 16,
    borderRadius: 16,
    marginBottom: 12,
  },
  recentTime: {
    fontFamily: "RobotoMono_500Medium",
    fontSize: 11,
    color: muted,
    marginBottom: 8,
  },
  recentDesc: {
    fontFamily: "Inter_400Regular",
    fontSize: 14,
    color: ink,
  },
});
