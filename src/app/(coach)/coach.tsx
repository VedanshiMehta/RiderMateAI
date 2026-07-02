import { Feather, Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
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
import { useRoadQuality } from "../../hooks/useRoadQuality";

const { width } = Dimensions.get("window");

const accent = "#c7df00";
const ink = "#111923";
const muted = "#65707d";
const paper = "#ffffff";
const orange = "#ea580c";
const greenDark = "#16a34a";
const cardBg = "#f2efeb"; // Light warm beige from mockup

export default function CoachScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  
  // Set to null initially since no rides have been recorded yet.
  // Once the Trips Database is built, this will be fetched from Firestore/AsyncStorage
  const lastRideData: any = null;

  const currentScore = lastRideData?.score || 0;
  const currentRoute = lastRideData?.route || "No rides completed yet";
  const currentHarshBrakes = lastRideData?.harshBrakesCount || 0;
  
  const metrics = {
    smoothBraking: lastRideData?.smoothBraking || 0,
    accelerationControl: lastRideData?.accelerationControl || 0,
    laneDiscipline: lastRideData?.laneDiscipline || 0,
    cornering: lastRideData?.cornering || 0,
  };

  const getColor = (val: number) => val >= 85 ? greenDark : val >= 70 ? accent : orange;

  // Mock data for the 30-day trend chart
  const trendData = lastRideData 
    ? [0.3, 0.4, 0.35, 0.5, 0.45, 0.6, 0.55, 0.65, 0.55, 0.7, 0.75, 0.75, 0.8]
    : Array(13).fill(0);

  return (
    <View style={styles.container}>
      <LinearGradient
        colors={["#eff6d2", "#ffffff"]}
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
          <Text style={styles.kicker}>AI · COACH</Text>
          <Text style={styles.title}>YOUR RIDE, SCORED.</Text>
          <Text style={styles.subtitle}>
            Personalised analysis of braking, acceleration, lane changes & cornering after every ride.
          </Text>
        </View>

        {/* Last Ride Card */}
        <View style={styles.lastRideCard}>
          <LinearGradient
            colors={["#fefdfb", "#eef4d1"]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0.5 }}
            style={StyleSheet.absoluteFill}
          />
          <Text style={styles.cardHeaderSmall}>LAST RIDE</Text>
          
          <View style={styles.scoreRow}>
            <Text style={styles.scoreBig}>{currentScore}</Text>
            <Text style={styles.scoreBase}>/100</Text>
          </View>

          <Text style={styles.routeDetails}>
            {currentRoute}
          </Text>

          {lastRideData && (
            <View style={styles.warningPill}>
              <Text style={styles.warningText}>
                You braked harshly <Text style={styles.warningTextBold}>{currentHarshBrakes} times</Text> near steep descents.
              </Text>
            </View>
          )}
        </View>

        {/* Behaviour Breakdown Card */}
        <View style={styles.breakdownCard}>
          <Text style={[styles.cardHeaderSmall, { marginBottom: 20 }]}>BEHAVIOUR BREAKDOWN</Text>

          {/* Smooth Braking */}
          <View style={styles.metricRow}>
            <View style={styles.metricHeader}>
              <Text style={styles.metricTitle}>Smooth Braking</Text>
              <Text style={styles.metricValue}>{metrics.smoothBraking}/100</Text>
            </View>
            <View style={styles.progressTrack}>
              <View style={[styles.progressFill, { width: `${metrics.smoothBraking}%`, backgroundColor: getColor(metrics.smoothBraking) }]} />
            </View>
          </View>

          {/* Acceleration Control */}
          <View style={styles.metricRow}>
            <View style={styles.metricHeader}>
              <Text style={styles.metricTitle}>Acceleration Control</Text>
              <Text style={styles.metricValue}>{metrics.accelerationControl}/100</Text>
            </View>
            <View style={styles.progressTrack}>
              <View style={[styles.progressFill, { width: `${metrics.accelerationControl}%`, backgroundColor: getColor(metrics.accelerationControl) }]} />
            </View>
          </View>

          {/* Lane Discipline */}
          <View style={styles.metricRow}>
            <View style={styles.metricHeader}>
              <Text style={styles.metricTitle}>Lane Discipline</Text>
              <Text style={styles.metricValue}>{metrics.laneDiscipline}/100</Text>
            </View>
            <View style={styles.progressTrack}>
              <View style={[styles.progressFill, { width: `${metrics.laneDiscipline}%`, backgroundColor: getColor(metrics.laneDiscipline) }]} />
            </View>
          </View>

          {/* Cornering */}
          <View style={styles.metricRow}>
            <View style={styles.metricHeader}>
              <Text style={styles.metricTitle}>Cornering</Text>
              <Text style={styles.metricValue}>{metrics.cornering}/100</Text>
            </View>
            <View style={styles.progressTrack}>
              <View style={[styles.progressFill, { width: `${metrics.cornering}%`, backgroundColor: getColor(metrics.cornering) }]} />
            </View>
          </View>
        </View>

        {/* Coach Insights Card */}
        <View style={styles.insightsCard}>
          <Text style={[styles.cardHeaderSmall, { marginBottom: 20 }]}>COACH INSIGHTS</Text>

          {lastRideData ? (
            <>
              <View style={styles.insightRow}>
                <View style={styles.insightIconCircle}>
                  <MaterialCommunityIcons name="brain" size={18} color="#9cae00" />
                </View>
                <Text style={styles.insightText}>Ease off the front brake on downhills</Text>
              </View>

              <View style={styles.insightRow}>
                <View style={styles.insightIconCircle}>
                  <Feather name="wind" size={18} color="#9cae00" />
                </View>
                <Text style={styles.insightText}>Try a smoother throttle in 2nd gear</Text>
              </View>

              <View style={styles.insightRow}>
                <View style={styles.insightIconCircle}>
                  <MaterialCommunityIcons name="speedometer" size={18} color="#9cae00" />
                </View>
                <Text style={styles.insightText}>Average lean angle on right turns is high</Text>
              </View>
            </>
          ) : (
            <Text style={{ fontFamily: "Outfit_400Regular", color: muted, fontSize: 14 }}>
              Take your first ride to generate personalized AI coaching insights!
            </Text>
          )}
        </View>

        {/* Stats Row */}
        <View style={styles.statsRow}>
          <View style={styles.statCard}>
            <Text style={styles.statBigText}>{lastRideData ? 42 : 0}</Text>
            <Text style={styles.statLabel}>RIDES</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={[styles.statBigText, { color: accent }]}>{lastRideData ? 82 : 0}</Text>
            <Text style={styles.statLabel}>AVG SCORE</Text>
          </View>
          <View style={styles.statCard}>
            <View style={{ flexDirection: "row", alignItems: "center" }}>
              <Feather name="arrow-up" size={18} color={greenDark} style={{ marginRight: 2, opacity: lastRideData ? 1 : 0 }} />
              <Text style={[styles.statBigText, { color: greenDark }]}>{lastRideData ? 12 : 0}</Text>
            </View>
            <Text style={styles.statLabel}>THIS WEEK</Text>
          </View>
        </View>

        {/* 30-Day Trend Chart */}
        <View style={styles.trendCard}>
          <View style={styles.trendHeader}>
            <Text style={styles.cardHeaderSmall}>30-DAY TREND</Text>
            {lastRideData && (
              <View style={{ flexDirection: "row", alignItems: "center" }}>
                <Feather name="trending-up" size={14} color={greenDark} style={{ marginRight: 4 }} />
                <Text style={styles.trendPercentage}>+14%</Text>
              </View>
            )}
          </View>

          <View style={styles.chartContainer}>
            {lastRideData ? (
              trendData.map((val, idx) => (
                <View key={idx} style={styles.barWrapper}>
                  <LinearGradient
                    colors={["#b6d000", "#e1f361"]}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 0, y: 1 }}
                    style={[styles.barFill, { height: `${val * 100}%` }]}
                  />
                </View>
              ))
            ) : (
              <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
                <Text style={{ fontFamily: "Outfit_400Regular", color: muted, fontSize: 14 }}>
                  Not enough data for trend analysis
                </Text>
              </View>
            )}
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
    color: "#a4b700",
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
    paddingRight: 20,
  },
  cardHeaderSmall: {
    fontFamily: "RobotoMono_500Medium",
    fontSize: 11,
    color: muted,
    letterSpacing: 2,
  },
  lastRideCard: {
    borderRadius: 24,
    padding: 24,
    marginBottom: 24,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "rgba(17, 25, 35, 0.04)",
  },
  scoreRow: {
    flexDirection: "row",
    alignItems: "baseline",
    marginTop: 16,
    marginBottom: 8,
  },
  scoreBig: {
    fontFamily: "Oswald_700Bold",
    fontSize: 72,
    color: "#b6d000",
    lineHeight: 80,
  },
  scoreBase: {
    fontFamily: "Oswald_700Bold",
    fontSize: 24,
    color: muted,
    marginLeft: 4,
  },
  routeDetails: {
    fontFamily: "Inter_500Medium",
    fontSize: 13,
    color: muted,
    marginBottom: 24,
  },
  warningPill: {
    backgroundColor: "rgba(234, 88, 12, 0.1)",
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 16,
  },
  warningText: {
    fontFamily: "Inter_400Regular",
    fontSize: 13,
    color: orange,
  },
  warningTextBold: {
    fontFamily: "Inter_600SemiBold",
    color: orange,
  },
  breakdownCard: {
    backgroundColor: paper,
    borderRadius: 24,
    padding: 24,
    marginBottom: 24,
    borderWidth: 1,
    borderColor: "rgba(17, 25, 35, 0.08)",
  },
  metricRow: {
    marginBottom: 16,
  },
  metricHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  metricTitle: {
    fontFamily: "Inter_500Medium",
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
  progressFill: {
    height: "100%",
    borderRadius: 3,
  },
  insightsCard: {
    backgroundColor: paper,
    borderRadius: 24,
    padding: 24,
    marginBottom: 24,
    borderWidth: 1,
    borderColor: "rgba(17, 25, 35, 0.08)",
  },
  insightRow: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: cardBg,
    padding: 16,
    borderRadius: 16,
    marginBottom: 12,
  },
  insightIconCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "rgba(199, 223, 0, 0.2)",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 16,
  },
  insightText: {
    flex: 1,
    fontFamily: "Inter_400Regular",
    fontSize: 14,
    color: ink,
    lineHeight: 20,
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
    color: ink,
    marginBottom: 8,
  },
  statLabel: {
    fontFamily: "RobotoMono_500Medium",
    fontSize: 10,
    color: muted,
    letterSpacing: 1,
  },
  trendCard: {
    backgroundColor: paper,
    borderRadius: 24,
    padding: 24,
    marginBottom: 24,
    borderWidth: 1,
    borderColor: "rgba(17, 25, 35, 0.08)",
  },
  trendHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 32,
  },
  trendPercentage: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 13,
    color: greenDark,
  },
  chartContainer: {
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "space-between",
    height: 100,
  },
  barWrapper: {
    flex: 1,
    height: "100%",
    justifyContent: "flex-end",
    marginHorizontal: 2,
  },
  barFill: {
    width: "100%",
    borderRadius: 4,
  },
});
