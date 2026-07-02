import { Feather, MaterialCommunityIcons } from "@expo/vector-icons";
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
  ActivityIndicator,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useRoute } from "../../context/RouteContext";
import { useLocation } from "../../context/LocationContext";
import { useUserLocation } from "../../hooks/useUserLocation";
import { useFuelEngine } from "../../hooks/useFuelEngine";
import { fetchNearbyStations, GasStation } from "../../services/gasStationService";

const { width } = Dimensions.get("window");

const ink = "#111923";
const muted = "#65707d";
const paper = "#ffffff";
const green = "#10b981";
const greenKicker = "#c7df00";
const cardBg = "#f3f1eb";
const highlightBg = "#fbfdf0";
const outlineColor = "rgba(17, 25, 35, 0.08)";

export default function FuelAiScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();

  const { route } = useRoute();
  const { location, currentCity: startCity } = useLocation();
  const startLat = location?.coords.latitude || 18.5204;
  const startLng = location?.coords.longitude || 73.8567;
  const [stations, setStations] = useState<GasStation[]>([]);
  const [loadingStations, setLoadingStations] = useState(true);

  // We read currency from the first loaded station to adapt dynamically
  const localCurrency = stations.length > 0 ? stations[0].currency : "₹";

  const {
    tankPercentage,
    kmRemaining,
    averageMileage,
    thisMonthSpend,
    forecastSpend,
    totalDistanceRidden,
    totalLitersUsed,
  } = useFuelEngine();

  useEffect(() => {
    async function loadStations() {
      // The user wants stations around their CURRENT LOCATION as they navigate.
      if (startLat && startLng) {
        setLoadingStations(true);
        const st = await fetchNearbyStations(startLat, startLng);
        setStations(st);
        setLoadingStations(false);
      }
    }
    loadStations();
  }, [startLat, startLng]);

  return (
    <View style={styles.container}>
      <LinearGradient
        colors={["#fae5e3", "#ffffff"]}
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
          <View style={styles.heroTopRow}>
            <View>
              <Text style={styles.kicker}>AI · FUEL</Text>
              <Text style={styles.title}>RUN OUT NEVER.</Text>
            </View>
          </View>
          <Text style={styles.subtitle}>
            Predict how far you can go, what you'll spend, and where to fuel up cheapest.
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

        {/* Tank Status Card */}
        <LinearGradient
          colors={["#fae8e5", "#fdfcfb"]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.card}
        >
          <Text style={styles.cardHeaderSmall}>TANK · {tankPercentage}%</Text>
          <View style={styles.tankRow}>
            {/* Custom Tank Visual */}
            <View style={styles.tankContainer}>
              <View style={styles.tankBg} />
              <View style={[styles.tankFillWrapper, { height: `${tankPercentage}%` }]}>
                <LinearGradient
                  colors={["#c7df00", "#f26451"]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 0, y: 1 }}
                  style={styles.tankGradient}
                />
              </View>
            </View>
            
            {/* Tank Stats */}
            <View style={styles.tankStats}>
              <Text style={styles.hugeText}>{kmRemaining}</Text>
              <Text style={styles.kmLabel}>KM REMAINING</Text>
              <Text style={styles.tankEstimate}>≈ {averageMileage} km/L based on your last 10 rides</Text>
            </View>
          </View>
        </LinearGradient>

        {/* Financial Forecast */}
        <View style={styles.twoColumnRow}>
          <View style={[styles.card, styles.halfCard]}>
            <Text style={styles.cardHeaderSmall}>THIS MONTH</Text>
            <Text style={styles.moneyText}>{localCurrency}{thisMonthSpend.toLocaleString()}</Text>
            <View style={styles.trendRow}>
              <Feather name="trending-down" size={14} color={green} style={{ marginRight: 4 }} />
              <Text style={styles.trendText}>12% vs last month</Text>
            </View>
          </View>
          
          <View style={[styles.card, styles.halfCard]}>
            <Text style={styles.cardHeaderSmall}>FORECAST</Text>
            <Text style={styles.moneyText}>{localCurrency}{forecastSpend.toLocaleString()}</Text>
            <Text style={styles.forecastDesc}>By month end</Text>
          </View>
        </View>

        {/* Cheapest Stations Card */}
        <View style={styles.card}>
          <Text style={[styles.cardHeaderSmall, { marginBottom: 16 }]}>CHEAPEST STATIONS · 5 KM</Text>

          {loadingStations ? (
            <ActivityIndicator size="small" color={greenKicker} style={{ marginVertical: 20 }} />
          ) : (
            stations.map((st, index) => {
              const isLast = index === stations.length - 1;
              const isCheapest = st.isCheapest;

              return (
                <View 
                  key={st.id} 
                  style={[
                    styles.stationRow, 
                    isCheapest ? styles.stationHighlightRow : null,
                    isLast ? { marginBottom: 0 } : null
                  ]}
                >
                  <View style={styles.stationLeft}>
                    <View style={[styles.stationIconCircle, { backgroundColor: isCheapest ? greenKicker : "#f0f0f0" }]}>
                      <MaterialCommunityIcons name="gas-station" size={20} color={isCheapest ? ink : muted} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={isCheapest ? styles.stationNameBold : styles.stationName}>{st.name}</Text>
                      <Text style={styles.stationDist}>{st.distanceKm} km</Text>
                    </View>
                  </View>
                  <View style={styles.stationRight}>
                    <Text style={styles.stationPrice}>{st.currency}{st.pricePerLiter.toFixed(2)}</Text>
                    {isCheapest && <Text style={styles.cheapestTag}>CHEAPEST</Text>}
                  </View>
                </View>
              );
            })
          )}
        </View>

        {/* Stats Row */}
        <View style={styles.statsRow}>
          <View style={styles.statCard}>
            <Text style={[styles.statBigText, { color: green }]}>{averageMileage}</Text>
            <Text style={styles.statLabel}>KM/L AVG</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statBigText}>{Math.round(totalDistanceRidden)}</Text>
            <Text style={styles.statLabel}>KM THIS WK</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statBigText}>{totalLitersUsed}L</Text>
            <Text style={styles.statLabel}>USED</Text>
          </View>
        </View>

        {/* Set Default Station Action */}
        <Pressable style={styles.actionPill}>
          <View style={styles.actionIconCircle}>
            <Feather name="map-pin" size={18} color={greenKicker} />
          </View>
          <View>
            <Text style={styles.actionTitle}>Set as default station</Text>
            <Text style={styles.actionDesc}>{stations.length > 0 ? stations[0].name : "Locating..."}</Text>
          </View>
        </Pressable>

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
  },
  logoText: {
    fontFamily: "RobotoMono_500Medium",
    fontSize: 20,
    color: "#1a1a1a",
    letterSpacing: 2,
  },
  
  // Route Banner Styles
  planBannerCard: {
    backgroundColor: "#fdfcfb",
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
    color: "#1a1a1a",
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
    color: "#1a1a1a",
    flex: 1,
  },
  clearRouteButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  planBannerIconWrapper: {
    marginRight: 8,
  },
  heroSection: {
    marginBottom: 32,
  },
  heroTopRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
  },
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
  card: {
    backgroundColor: paper,
    borderRadius: 24,
    padding: 24,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: outlineColor,
  },
  cardHeaderSmall: {
    fontFamily: "RobotoMono_500Medium",
    fontSize: 11,
    color: muted,
    letterSpacing: 2,
    marginBottom: 16,
  },
  tankRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  tankContainer: {
    width: 56,
    height: 120,
    borderRadius: 28,
    backgroundColor: "#e5e5e5",
    marginRight: 24,
    overflow: "hidden",
    position: "relative",
  },
  tankBg: {
    position: "absolute",
    top: 0,
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: "#e5e5e5",
  },
  tankFillWrapper: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    height: "62%",
    overflow: "hidden",
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
  },
  tankGradient: {
    width: 56,
    height: "100%",
  },
  tankStats: {
    flex: 1,
    justifyContent: "center",
  },
  hugeText: {
    fontFamily: "Oswald_700Bold",
    fontSize: 64,
    color: ink,
    lineHeight: 70,
  },
  kmLabel: {
    fontFamily: "RobotoMono_500Medium",
    fontSize: 11,
    color: muted,
    letterSpacing: 2,
    marginBottom: 8,
  },
  tankEstimate: {
    fontFamily: "Inter_400Regular",
    fontSize: 13,
    color: muted,
  },
  twoColumnRow: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  halfCard: {
    flex: 1,
    marginHorizontal: 4,
  },
  moneyText: {
    fontFamily: "Oswald_700Bold",
    fontSize: 32,
    color: ink,
    marginBottom: 8,
  },
  trendRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  trendText: {
    fontFamily: "Inter_500Medium",
    fontSize: 12,
    color: green,
  },
  forecastDesc: {
    fontFamily: "Inter_500Medium",
    fontSize: 12,
    color: muted,
  },
  stationRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 20,
  },
  stationHighlightRow: {
    backgroundColor: highlightBg,
    borderWidth: 1,
    borderColor: greenKicker,
  },
  stationLeft: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
  },
  stationIconCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 16,
  },
  stationNameBold: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 14,
    color: ink,
    marginBottom: 2,
  },
  stationName: {
    fontFamily: "Inter_500Medium",
    fontSize: 14,
    color: ink,
    marginBottom: 2,
  },
  stationDist: {
    fontFamily: "Inter_400Regular",
    fontSize: 12,
    color: muted,
  },
  stationRight: {
    alignItems: "flex-end",
    marginLeft: 16,
  },
  stationPrice: {
    fontFamily: "RobotoMono_500Medium",
    fontSize: 16,
    color: ink,
  },
  cheapestTag: {
    fontFamily: "RobotoMono_500Medium",
    fontSize: 9,
    color: greenKicker,
    letterSpacing: 1,
    marginTop: 4,
  },
  statsRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 24,
    marginTop: 8,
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
    fontSize: 28,
    color: ink,
    marginBottom: 8,
  },
  statLabel: {
    fontFamily: "RobotoMono_500Medium",
    fontSize: 10,
    color: muted,
    letterSpacing: 1,
  },
  actionPill: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: cardBg,
    padding: 16,
    borderRadius: 24,
  },
  actionIconCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: highlightBg,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 16,
  },
  actionTitle: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 15,
    color: ink,
    marginBottom: 2,
  },
  actionDesc: {
    fontFamily: "Inter_400Regular",
    fontSize: 13,
    color: muted,
  },
});
