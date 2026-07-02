import { Feather } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import React, { useState } from "react";
import {
  ActivityIndicator,
  Dimensions,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useRouteWeather } from "../../hooks/useRouteWeather";
import { M3Loader } from "../../components/M3Loader";
import { useRoute } from "../../context/RouteContext";

const { width } = Dimensions.get("window");

const ink = "#111923";
const muted = "#65707d";
const paper = "#ffffff";
const red = "#ef4444";
const orange = "#f97316";
const green = "#10b981";
const greenKicker = "#c7df00";
const cardBg = "#f3f1eb";
const outlineColor = "rgba(17, 25, 35, 0.08)";

export default function WeatherScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { route, setRoute, clearRoute } = useRoute();
  const { weatherData, loading } = useRouteWeather();
  const [showPicker, setShowPicker] = useState(false);

  // Helper to dynamically get weather icon and color
  const getWeatherIcon = (condition: string) => {
    const cond = condition ? condition.toLowerCase() : "";
    if (cond.includes("clear") || cond.includes("sun")) {
      return { name: "sun" as const, color: "#f97316", bgColor: "#ffedd5" };
    }
    if (cond.includes("cloud") || cond.includes("overcast")) {
      return { name: "sun" as const, color: "#3b82f6", bgColor: "#dbeafe" };
    }
    if (cond.includes("rain") || cond.includes("drizzle") || cond.includes("shower")) {
      return { name: "cloud-rain" as const, color: "#f97316", bgColor: "#ffedd5" };
    }
    if (cond.includes("storm") || cond.includes("lightning")) {
      return { name: "cloud-lightning" as const, color: red, bgColor: "#fce8e6" };
    }
    if (cond.includes("fog") || cond.includes("mist") || cond.includes("haze")) {
      return { name: "cloud" as const, color: red, bgColor: "#fce8e6" };
    }
    if (cond.includes("wind") || cond.includes("gust") || cond.includes("crosswind")) {
      return { name: "wind" as const, color: "#f97316", bgColor: "#ffedd5" };
    }
    if (cond.includes("snow") || cond.includes("ice") || cond.includes("hail")) {
      return { name: "cloud-snow" as const, color: "#3b82f6", bgColor: "#dbeafe" };
    }
    return { name: "sun" as const, color: "#f97316", bgColor: "#ffedd5" };
  };

  const getNextUpdateStyle = (title: string, desc: string, conditionType?: string) => {
    const text = (conditionType || title || desc || "").toLowerCase();
    if (text.includes("rain") || text.includes("drizzle") || text.includes("shower")) {
      return {
        icon: "cloud-rain" as const,
        color: red,
        bgColor: "#fce8e6",
      };
    }
    if (text.includes("wind") || text.includes("gust")) {
      return {
        icon: "wind" as const,
        color: orange,
        bgColor: "#ffedd5",
      };
    }
    if (text.includes("fog") || text.includes("mist") || text.includes("haze")) {
      return {
        icon: "cloud" as const,
        color: red,
        bgColor: "#fce8e6",
      };
    }
    if (text.includes("storm") || text.includes("lightning")) {
      return {
        icon: "cloud-lightning" as const,
        color: red,
        bgColor: "#fce8e6",
      };
    }
    if (text.includes("snow") || text.includes("ice") || text.includes("hail")) {
      return {
        icon: "cloud-snow" as const,
        color: red,
        bgColor: "#fce8e6",
      };
    }
    return {
      icon: "sun" as const,
      color: green,
      bgColor: "#dcfce7",
    };
  };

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
          <Text style={styles.kicker}>RIDING · WEATHER</Text>
          <Text style={styles.title}>SKY AHEAD, CLEAR PLAN.</Text>
          <Text style={styles.subtitle}>
            Rain, crosswinds and fog mapped to your route — minute-by-minute.
          </Text>
        </View>

        {loading || !weatherData ? (
          <View style={{ flex: 1, justifyContent: "center", alignItems: "center", marginTop: 40 }}>
            {Platform.OS === "android" ? (
              <M3Loader color={greenKicker} />
            ) : (
              <ActivityIndicator size="large" color={greenKicker} />
            )}
            <Text style={{ marginTop: 16, fontFamily: "RobotoMono_500Medium", color: muted }}>
              Fetching live weather...
            </Text>
          </View>
        ) : (
          <>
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
                        const startCity = weatherData?.current?.cityName
                          ? weatherData.current.cityName.charAt(0).toUpperCase() + weatherData.current.cityName.slice(1).toLowerCase()
                          : "Bandra";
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

            {/* Main Weather Card */}
            <LinearGradient
              colors={["#fbdcd8", "#ffffff", "#eaf8ed"]}
              locations={[0, 0.5, 1]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.mainCard}
            >
              <View style={styles.weatherTopRow}>
                <View>
                  <Text style={styles.cardHeaderSmall}>NOW · {weatherData.current.cityName}</Text>
                  <View style={styles.hugeTempRow}>
                    <Text style={styles.hugeTemp}>{weatherData.current.temp}</Text>
                    <Text style={styles.hugeDegree}>°</Text>
                  </View>
                </View>
                <Feather
                  name={getWeatherIcon(weatherData.current.condition).name}
                  size={48}
                  color={getWeatherIcon(weatherData.current.condition).color}
                />
              </View>
              
              <Text style={styles.weatherSubtext}>{weatherData.current.condition} · feels {weatherData.current.feelsLike}°</Text>

              <View style={styles.miniCardsRow}>
                <View style={styles.miniCard}>
                  <Text style={styles.miniCardLabel}>WIND</Text>
                  <Text style={styles.miniCardValue}>{weatherData.current.windSpeed}</Text>
                  <Text style={styles.miniCardUnit}>km/h {weatherData.current.windDir}</Text>
                </View>
                <View style={styles.miniCard}>
                  <Text style={styles.miniCardLabel}>HUMIDITY</Text>
                  <Text style={styles.miniCardValue}>{weatherData.current.humidity}%</Text>
                </View>
                <View style={styles.miniCard}>
                  <Text style={styles.miniCardLabel} numberOfLines={1} adjustsFontSizeToFit>VISIBILITY</Text>
                  <Text style={styles.miniCardValue}>{weatherData.current.visibilityKm} KM</Text>
                </View>
              </View>
            </LinearGradient>

            {/* Next Live Location Weather Update Card (Only show if route is set) */}
            {route.destination && weatherData.alert && (() => {
              const style = getNextUpdateStyle(
                weatherData.alert.title,
                weatherData.alert.description,
                weatherData.alert.conditionType
              );
              return (
                <View style={styles.card}>
                  <View style={styles.alertRow}>
                    <View style={[styles.alertIconCircle, { backgroundColor: style.bgColor }]}>
                      <Feather 
                        name={style.icon} 
                        size={24} 
                        color={style.color} 
                      />
                    </View>
                    <View style={styles.alertInfo}>
                      <Text style={[styles.alertTitle, { color: style.color }]}>
                        {weatherData.alert.title}
                      </Text>
                      <Text style={styles.alertDesc}>{weatherData.alert.description}</Text>
                    </View>
                  </View>
                </View>
              );
            })()}

            {/* Along Your Route Card (Only show if destination selected) */}
            {route.destination && weatherData.routeForecast && weatherData.routeForecast.length > 0 && (
              <View style={styles.card}>
                <Text style={[styles.cardHeaderSmall, { marginBottom: 16 }]}>ALONG YOUR ROUTE</Text>

                {weatherData.routeForecast.map((forecast, index) => {
                  const isClear = forecast.severity === "clear";
                  const isWarning = forecast.severity === "warning";
                  const isDanger = forecast.severity === "danger";

                  const weatherIcon = getWeatherIcon(forecast.condition);
                  const iconName = weatherIcon.name;
                  const iconColor = weatherIcon.color;
                  
                  const bgColor = weatherIcon.bgColor;
                  const distColor = isClear ? ink : isWarning ? orange : red;

                  return (
                    <View 
                      key={forecast.id} 
                      style={[styles.routeRow, index === weatherData.routeForecast.length - 1 && { marginBottom: 0 }]}
                    >
                      <View style={styles.routeLeft}>
                        <View style={[styles.routeIconCircle, { backgroundColor: bgColor }]}>
                          <Feather name={iconName} size={20} color={iconColor} />
                        </View>
                        <View style={{ flex: 1 }}>
                          <Text style={styles.routeNameBold}>{forecast.locationName}</Text>
                          <Text style={styles.routeDesc}>{forecast.condition}</Text>
                        </View>
                      </View>
                      <Text style={[styles.routeDist, { color: distColor }]}>{forecast.distanceRange}</Text>
                    </View>
                  );
                })}
              </View>
            )}

            {/* Stats Row (Only show if destination selected) */}
            {route.destination && (
              <View style={styles.statsRow}>
                <View style={styles.statCard}>
                  <Text style={[styles.statBigText, { color: orange }]}>{weatherData.stats.alerts}</Text>
                  <Text style={styles.statLabel}>ALERTS</Text>
                </View>
                <View style={styles.statCard}>
                  <Text style={[styles.statBigText, { color: greenKicker }]} numberOfLines={1} adjustsFontSizeToFit>{weatherData.stats.nextUpdateValue}</Text>
                  <Text style={styles.statLabel} numberOfLines={1} adjustsFontSizeToFit>{weatherData.stats.nextUpdateLabel}</Text>
                </View>
                <View style={styles.statCard}>
                  <Text style={[styles.statBigText, { color: green }]}>{weatherData.stats.rideScore}</Text>
                  <Text style={styles.statLabel}>RIDE SCORE</Text>
                </View>
              </View>
            )}
          </>
        )}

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
    borderWidth: 1,
    borderColor: outlineColor,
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
  mainCard: {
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
    marginBottom: 8,
  },
  weatherTopRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  hugeTempRow: {
    flexDirection: "row",
    alignItems: "flex-start",
  },
  hugeTemp: {
    fontFamily: "Oswald_700Bold",
    fontSize: 64,
    color: ink,
    lineHeight: 70,
  },
  hugeDegree: {
    fontFamily: "Oswald_700Bold",
    fontSize: 32,
    color: ink,
    marginTop: 6,
  },
  weatherSubtext: {
    fontFamily: "Inter_400Regular",
    fontSize: 15,
    color: muted,
    marginBottom: 24,
  },
  miniCardsRow: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  miniCard: {
    flex: 1,
    backgroundColor: cardBg,
    borderRadius: 16,
    paddingVertical: 16,
    paddingHorizontal: 8,
    marginHorizontal: 4,
    alignItems: "center",
  },
  miniCardLabel: {
    fontFamily: "RobotoMono_500Medium",
    fontSize: 10,
    color: muted,
    letterSpacing: 1,
    marginBottom: 8,
  },
  miniCardValue: {
    fontFamily: "Oswald_700Bold",
    fontSize: 20,
    color: ink,
    marginBottom: 2,
  },
  miniCardUnit: {
    fontFamily: "Inter_400Regular",
    fontSize: 11,
    color: muted,
  },
  alertRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  alertIconCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 16,
  },
  alertInfo: {
    flex: 1,
  },
  alertTitle: {
    fontFamily: "Oswald_700Bold",
    fontSize: 20,
    color: red,
    textTransform: "uppercase",
    marginBottom: 4,
  },
  alertDesc: {
    fontFamily: "Inter_400Regular",
    fontSize: 13,
    color: muted,
    lineHeight: 18,
  },
  routeRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: cardBg,
    marginBottom: 12,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 20,
  },
  routeLeft: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
  },
  routeIconCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 16,
  },
  routeNameBold: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 14,
    color: ink,
    marginBottom: 2,
  },
  routeDesc: {
    fontFamily: "Inter_400Regular",
    fontSize: 13,
    color: muted,
  },
  routeDist: {
    fontFamily: "RobotoMono_500Medium",
    fontSize: 12,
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
    fontSize: 30,
    marginBottom: 8,
  },
  statLabel: {
    fontFamily: "RobotoMono_500Medium",
    fontSize: 10,
    color: muted,
    letterSpacing: 1,
  },
  // New Styles for Plan Banner and Selector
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
  pinCircleActive: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "#dcfce7",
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
  pickerContainer: {
    marginTop: 16,
    borderTopWidth: 1,
    borderTopColor: outlineColor,
    paddingTop: 12,
  },
  pickerTitle: {
    fontFamily: "RobotoMono_500Medium",
    fontSize: 10,
    color: muted,
    letterSpacing: 1.5,
    marginBottom: 8,
  },
  pickerChips: {
    flexDirection: "row",
    gap: 8,
    paddingBottom: 4,
  },
  pickerChip: {
    backgroundColor: cardBg,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: outlineColor,
  },
  pickerChipText: {
    fontFamily: "Inter_500Medium",
    fontSize: 12,
    color: ink,
  },
});
