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

const { width } = Dimensions.get("window");

const ink = "#111923";
const muted = "#65707d";
const paper = "#ffffff";
const red = "#e12b38";
const redLight = "#fce8e8";
const greenStatus = "#10b981"; // Status text green
const greenBrand = "#b6cc00"; // Yellow-green
const greenBrandLight = "#f5f7e6";
const orange = "#f97316";
const orangeLight = "#feece3";
const cardBg = "#f3f1eb";

import { useBleManager } from "../../contexts/BleContext";

export default function HelmetScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { getDeviceByType, disconnectDevice } = useBleManager();

  const helmet = getDeviceByType("helmet");
  const isConnected = helmet && helmet.status === "CONNECTED";
  const batteryLevel = helmet?.battery || 0;

  // Local state for UI specifics that don't need global sync
  const [ridersConnected, setRidersConnected] = useState(1);
  const [talkTime, setTalkTime] = useState("--");

  useEffect(() => {
    if (isConnected) {
      setTalkTime(batteryLevel > 20 ? "14H" : "2H");
      setRidersConnected(4); // Simulated WebRTC room join
    } else {
      setTalkTime("--");
      setRidersConnected(1);
    }
  }, [isConnected, batteryLevel]);

  return (
    <View style={styles.container}>
      <LinearGradient
        colors={["#fae5e3", "#ffffff"]}
        start={{ x: 0, y: 0 }}
        end={{ x: 0, y: 0.3 }}
        style={StyleSheet.absoluteFill}
      />
      <ScrollView
        contentContainerStyle={[styles.scrollContent, { paddingTop: insets.top + 20, flexGrow: 1 }]}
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
          <Text style={styles.kicker}>HARDWARE · HELMET</Text>
          <Text style={styles.title}>YOUR HELMET, CONNECTED.</Text>
          <Text style={styles.subtitle}>
            Crash SOS, turn-by-turn voice, music and intercom — all in your lid.
          </Text>
        </View>

        {!isConnected ? (
          <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', marginTop: 40 }}>
            <View style={{ width: 80, height: 80, borderRadius: 40, backgroundColor: 'rgba(17,25,35,0.05)', justifyContent: 'center', alignItems: 'center', marginBottom: 24 }}>
              <Feather name="bluetooth" size={32} color={muted} />
            </View>
            <Text style={{ fontFamily: "Oswald_700Bold", fontSize: 24, color: ink, marginBottom: 8 }}>NO HELMET CONNECTED</Text>
            <Text style={{ fontFamily: "Inter_400Regular", fontSize: 15, color: muted, textAlign: 'center', marginBottom: 32, paddingHorizontal: 20 }}>
              Connect a RiderMate AI compatible smart helmet or standard Bluetooth headset to unlock these features.
            </Text>
            
            <Pressable 
              style={{ backgroundColor: ink, paddingVertical: 16, paddingHorizontal: 32, borderRadius: 100, flexDirection: 'row', alignItems: 'center' }}
              onPress={() => router.push('/(devices)/devices')}
            >
              <Feather name="plus" size={18} color={paper} style={{ marginRight: 8 }} />
              <Text style={{ fontFamily: "Inter_600SemiBold", fontSize: 15, color: paper }}>Pair New Device</Text>
            </Pressable>

            {/* Dev override to simulate connecting 
            <Pressable onPress={() => setIsConnected(true)} style={{ marginTop: 24 }}>
              <Text style={{ color: muted, textDecorationLine: 'underline', fontSize: 12 }}>[Dev] Simulate Connection</Text>
            </Pressable>
            */}
          </View>
        ) : (
          <>
            {/* Connected Card - Now tappable to toggle connection! */}
            <Pressable onPress={() => helmet && disconnectDevice(helmet.id)}>
          <LinearGradient
            colors={isConnected ? ["#fbd5cf", "#fcfcfc"] : ["#e2e8f0", "#fcfcfc"]}
            locations={[0, 0.7]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.connectedCard}
          >
            <View style={styles.connectedTopRow}>
              <View>
                <Text style={styles.cardHeaderSmall}>RIDR HELMET PRO</Text>
                <Text style={styles.connectedTitle}>{isConnected ? "CONNECTED" : "DISCONNECTED"}</Text>
                <Text style={styles.connectedSubtitle}>{isConnected ? "Paired · 12 days · firmware 2.4.1" : "Tap to reconnect BLE"}</Text>
              </View>
              <View style={[styles.headphoneSquircle, !isConnected && { backgroundColor: muted }]}>
                <Feather name={isConnected ? "headphones" : "bluetooth"} size={24} color={paper} />
              </View>
            </View>
            <View style={styles.batteryRow}>
              <Feather name={isConnected ? "battery" : "battery-charging"} size={16} color={isConnected ? (batteryLevel > 20 ? greenStatus : red) : muted} style={{ marginRight: 8 }} />
              <View style={styles.batteryTrack}>
                <View style={[styles.batteryFill, { width: `${batteryLevel}%`, backgroundColor: batteryLevel > 20 ? greenStatus : red }]} />
              </View>
              <Text style={styles.batteryText}>{isConnected ? `${batteryLevel}%` : "--"}</Text>
            </View>
          </LinearGradient>
        </Pressable>

        {/* Features 2x2 Grid */}
        <View style={styles.featuresGridContainer}>
          <View style={styles.featuresRow}>
            {/* Crash SOS Card */}
            <View style={[styles.featureCard, { marginRight: 12 }]}>
              <View style={[styles.iconCircle, { backgroundColor: redLight }]}>
                <MaterialCommunityIcons name="shield-alert-outline" size={20} color={red} />
              </View>
              <Text style={styles.featureTitle}>CRASH SOS</Text>
              <Text style={styles.featureDesc}>Auto-call 3 contacts on impact</Text>
              <Text style={styles.featureStatus}>ARMED</Text>
            </View>

            {/* Voice Nav Card */}
            <View style={styles.featureCard}>
              <View style={[styles.iconCircle, { backgroundColor: greenBrandLight }]}>
                <Feather name="compass" size={20} color={greenBrand} />
              </View>
              <Text style={styles.featureTitle}>VOICE NAV</Text>
              <Text style={styles.featureDesc}>Turn-by-turn in your ear</Text>
              <Text style={styles.featureStatus}>ON</Text>
            </View>
          </View>

          <View style={styles.featuresRow}>
            {/* Music Card */}
            <View style={[styles.featureCard, { marginRight: 12 }]}>
              <View style={[styles.iconCircle, { backgroundColor: redLight }]}>
                <Feather name="music" size={20} color={red} />
              </View>
              <Text style={styles.featureTitle}>MUSIC</Text>
              <Text style={styles.featureDesc}>Auto-duck on alerts</Text>
            </View>

            {/* Intercom Card */}
            <View style={styles.featureCard}>
              <View style={[styles.iconCircle, { backgroundColor: orangeLight }]}>
                <Ionicons name="chatbubbles-outline" size={20} color={orange} />
              </View>
              <Text style={styles.featureTitle}>INTERCOM</Text>
              <Text style={styles.featureDesc}>4 riders connected</Text>
            </View>
          </View>
        </View>

        {/* Controls Card */}
        <View style={styles.controlsCard}>
          <Text style={[styles.cardHeaderSmall, { marginBottom: 20 }]}>CONTROLS</Text>

          <View style={styles.controlRow}>
            <View style={[styles.controlIconCircle, { backgroundColor: greenBrandLight }]}>
              <MaterialCommunityIcons name="access-point" size={18} color={greenBrand} />
            </View>
            <View style={styles.controlTextContainer}>
              <Text style={styles.controlTitle}>Noise cancellation</Text>
              <Text style={styles.controlSubtitle}>Wind cut: 80%</Text>
            </View>
            <Text style={styles.controlBadge}>HIGH</Text>
          </View>

          <View style={[styles.controlRow, { marginBottom: 0 }]}>
            <View style={[styles.controlIconCircle, { backgroundColor: greenBrandLight }]}>
              <Feather name="music" size={18} color={greenBrand} />
            </View>
            <View style={styles.controlTextContainer}>
              <Text style={styles.controlTitle}>Volume balance</Text>
              <Text style={styles.controlSubtitle}>Music 40% · Nav 100%</Text>
            </View>
          </View>
        </View>

        {/* Stats Row */}
        <View style={styles.statsRow}>
          <View style={styles.statCard}>
            <Text style={[styles.statBigText, { color: isConnected ? (batteryLevel > 20 ? greenStatus : red) : muted }]}>{isConnected ? `${batteryLevel}%` : "--"}</Text>
            <Text style={styles.statLabel}>BATTERY</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={[styles.statBigText, !isConnected && { color: muted }]}>{talkTime}</Text>
            <Text style={styles.statLabel}>TALK TIME</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={[styles.statBigText, { color: isConnected ? greenBrand : muted }]}>{ridersConnected}</Text>
            <Text style={styles.statLabel}>INTERCOM</Text>
          </View>
        </View>

        <View style={{ height: 40 }} />
          </>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#fafafa",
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
    borderColor: "rgba(17, 25, 35, 0.04)",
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
    color: greenBrand,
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
  connectedCard: {
    borderRadius: 24,
    padding: 24,
    marginBottom: 24,
    borderWidth: 1,
    borderColor: "rgba(17, 25, 35, 0.08)",
  },
  connectedTopRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 24,
  },
  connectedTitle: {
    fontFamily: "Oswald_700Bold",
    fontSize: 28,
    color: ink,
    textTransform: "uppercase",
    marginBottom: 4,
    marginTop: 8,
  },
  connectedSubtitle: {
    fontFamily: "Inter_400Regular",
    fontSize: 13,
    color: muted,
  },
  headphoneSquircle: {
    width: 60,
    height: 60,
    borderRadius: 20,
    backgroundColor: "#f26451",
    alignItems: "center",
    justifyContent: "center",
  },
  batteryRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  batteryTrack: {
    flex: 1,
    height: 6,
    backgroundColor: "#e5e5e5",
    borderRadius: 3,
    marginRight: 12,
    overflow: "hidden",
  },
  batteryFill: {
    height: "100%",
    backgroundColor: greenStatus,
    borderRadius: 3,
  },
  batteryText: {
    fontFamily: "RobotoMono_500Medium",
    fontSize: 12,
    color: ink,
  },
  featuresGridContainer: {
    marginBottom: 24,
  },
  featuresRow: {
    flexDirection: "row",
    marginBottom: 12,
  },
  featureCard: {
    flex: 1,
    backgroundColor: paper,
    borderRadius: 24,
    padding: 20,
    borderWidth: 1,
    borderColor: "rgba(17, 25, 35, 0.08)",
  },
  iconCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 20,
  },
  featureTitle: {
    fontFamily: "Oswald_700Bold",
    fontSize: 18,
    color: ink,
    textTransform: "uppercase",
    marginBottom: 6,
  },
  featureDesc: {
    fontFamily: "Inter_400Regular",
    fontSize: 13,
    color: muted,
    lineHeight: 18,
    marginBottom: 12,
  },
  featureStatus: {
    fontFamily: "RobotoMono_500Medium",
    fontSize: 11,
    color: greenStatus,
    letterSpacing: 1,
  },
  controlsCard: {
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
  controlRow: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: cardBg,
    padding: 16,
    borderRadius: 20,
    marginBottom: 12,
  },
  controlIconCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 16,
  },
  controlTextContainer: {
    flex: 1,
  },
  controlTitle: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 14,
    color: ink,
    marginBottom: 4,
  },
  controlSubtitle: {
    fontFamily: "Inter_400Regular",
    fontSize: 13,
    color: muted,
  },
  controlBadge: {
    fontFamily: "RobotoMono_500Medium",
    fontSize: 11,
    color: greenStatus,
    letterSpacing: 1,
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
});
