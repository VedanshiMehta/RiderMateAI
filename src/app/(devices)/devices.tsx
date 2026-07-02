import React from "react";
import { View, Text, StyleSheet, ScrollView, Pressable, ActivityIndicator } from "react-native";
import { Feather, MaterialCommunityIcons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import { useBleManager, DeviceState, ScannedDevice } from "../../contexts/BleContext";

const ink = "#111923";
const muted = "#65707d";
const paper = "#ffffff";
const greenBrand = "#b6cc00"; // Yellow-green
const cardBg = "#fafafa";

export default function DevicesScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { 
    devices, 
    discoveredDevices, 
    isScanning, 
    scanForDevices, 
    pairDevice,
    disconnectDevice 
  } = useBleManager();

  const devicesList = Object.values(devices);
  const liveCount = devicesList.filter(d => d.status === "CONNECTED").length;
  const pairedCount = devicesList.filter(d => d.status === "PROFILE ONLY").length;
  const availableCount = devicesList.filter(d => d.status === "NOT PAIRED").length;

  const renderIcon = (device: DeviceState, size: number) => {
    if (device.iconFamily === "MaterialCommunityIcons") {
      return <MaterialCommunityIcons name={device.icon as any} size={size} color={device.color.replace('200', '600')} />;
    }
    return <Feather name={device.icon as any} size={size} color={device.color.replace('200', '600')} />;
  };

  const getPillStyle = (status: string) => {
    switch (status) {
      case "CONNECTED": return { bg: "#d1fae5", text: "#059669" };
      case "PROFILE ONLY": return { bg: "#ffe4e6", text: "#e11d48" };
      default: return { bg: "#f1f5f9", text: "#64748b" };
    }
  };

  return (
    <View style={styles.container}>
      <LinearGradient
        colors={["#f3f8e6", "#fafafa"]}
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
          <Pressable style={styles.backButton} onPress={() => router.back()}>
            <Feather name="arrow-left" size={20} color={ink} />
          </Pressable>
          <Text style={styles.logoText}>RIDR</Text>
        </View>

        {/* Hero Section */}
        <View style={styles.heroSection}>
          <Text style={styles.kicker}>SETTINGS · HARDWARE</Text>
          <Text style={styles.title}>CONNECTED DEVICES.</Text>
          <Text style={styles.subtitle}>
            RIDR works phone-only. Pair hardware to unlock crash SOS, live telemetry and the digital key.
          </Text>
        </View>

        {/* Stats Row */}
        <View style={styles.statsRow}>
          <View style={styles.statCard}>
            <Text style={[styles.statBigText, { color: "#059669" }]}>{liveCount}</Text>
            <Text style={styles.statLabel}>LIVE</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statBigText}>{pairedCount}</Text>
            <Text style={styles.statLabel}>PAIRED</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statBigText}>{availableCount}</Text>
            <Text style={styles.statLabel}>AVAILABLE</Text>
          </View>
        </View>

        {/* Section Header */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>YOUR GEAR</Text>
          <Pressable style={{ flexDirection: 'row', alignItems: 'center' }} onPress={scanForDevices}>
            {isScanning ? (
              <ActivityIndicator size="small" color={greenBrand} style={{ marginRight: 8 }} />
            ) : (
              <Feather name="refresh-cw" size={14} color={greenBrand} style={{ marginRight: 4 }} />
            )}
            <Text style={{ fontFamily: "Inter_600SemiBold", fontSize: 13, color: greenBrand }}>
              {isScanning ? "Scanning..." : "Scan"}
            </Text>
          </Pressable>
        </View>

        {/* EMPTY STATE */}
        {devicesList.length === 0 && (
          <View style={styles.emptyState}>
            <Feather name="bluetooth" size={32} color={muted} style={{ marginBottom: 12, opacity: 0.5 }} />
            <Text style={styles.emptyTitle}>No gear paired yet</Text>
            <Text style={styles.emptySubtitle}>Tap Scan above to find your helmet, smartwatch, or bike module.</Text>
          </View>
        )}

        {/* Device Cards */}
        {devicesList.map(device => {
          const pill = getPillStyle(device.status);
          const isConnected = device.status === "CONNECTED";
          
          return (
            <View key={device.id} style={styles.deviceCard}>
              <View style={styles.deviceCardHeader}>
                <View style={[styles.deviceIconCircle, { backgroundColor: device.color + '40' }]}>
                  {renderIcon(device, 20)}
                </View>
                <View style={styles.deviceInfo}>
                  <Text style={styles.deviceName}>{device.name}</Text>
                  <Text style={styles.deviceSubtitle}>{device.subtitle}</Text>
                </View>
                <View style={[styles.statusPill, { backgroundColor: pill.bg }]}>
                  <Text style={[styles.statusPillText, { color: pill.text }]}>
                    {isConnected ? "BT " : ""}{device.status}
                  </Text>
                </View>
              </View>

              {/* Battery Bar */}
              {device.battery !== null && device.battery !== undefined && (
                <View style={styles.batteryRow}>
                  <Feather name="battery" size={14} color="#059669" />
                  <View style={styles.batteryTrack}>
                    <View style={[styles.batteryFill, { width: `${device.battery}%`, backgroundColor: "#059669" }]} />
                  </View>
                  <Text style={styles.batteryText}>{device.battery}%</Text>
                </View>
              )}

              {/* Action Button */}
              <Pressable 
                style={styles.actionButton}
                onPress={() => disconnectDevice(device.id)}
              >
                <Feather name={isConnected ? "bluetooth" : "trash-2"} size={16} color={ink} style={{ marginRight: 8 }} />
                <Text style={styles.actionButtonText}>
                  {isConnected ? "Disconnect" : "Remove"}
                </Text>
              </Pressable>
            </View>
          );
        })}

        {/* NEARBY DEVICES (Scanning Results) */}
        {discoveredDevices.length > 0 && (
          <View style={{ marginTop: 24 }}>
            <Text style={[styles.sectionTitle, { marginBottom: 16 }]}>NEARBY DEVICES</Text>
            {discoveredDevices.map(scanned => (
              <Pressable 
                key={scanned.id} 
                style={styles.scannedCard}
                onPress={() => pairDevice(scanned)}
              >
                <View style={[styles.deviceIconCircle, { backgroundColor: "#f1f5f9", marginRight: 16 }]}>
                  <Feather name="bluetooth" size={18} color={muted} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.deviceName}>{scanned.name}</Text>
                  <Text style={styles.deviceSubtitle}>RSSI {scanned.rssi} dBm · Tap to pair</Text>
                </View>
                <Feather name="plus" size={20} color={ink} />
              </Pressable>
            ))}
          </View>
        )}
        
        {/* Settings Info Block */}
        <View style={styles.infoBlock}>
          <Text style={styles.infoKicker}>WHAT EACH UNLOCKS</Text>
          <View style={styles.infoCard}>
            <View style={styles.infoRow}>
              <View style={[styles.infoIcon, { backgroundColor: '#d1fae5' }]}><Feather name="wifi" size={16} color="#059669" /></View>
              <View style={{ flex: 1 }}>
                <Text style={styles.infoTitle}>Phone only</Text>
                <Text style={styles.infoDesc}>Coach, hazards, fatigue, weather</Text>
              </View>
              <Feather name="chevron-right" size={16} color={muted} />
            </View>
            <View style={styles.infoDivider} />
            <View style={styles.infoRow}>
              <View style={[styles.infoIcon, { backgroundColor: '#ffe4e6' }]}><Feather name="headphones" size={16} color="#e11d48" /></View>
              <View style={{ flex: 1 }}>
                <Text style={styles.infoTitle}>Helmet</Text>
                <Text style={styles.infoDesc}>Voice nav, crash SOS, intercom</Text>
              </View>
              <Feather name="chevron-right" size={16} color={muted} />
            </View>
            <View style={styles.infoDivider} />
            <View style={styles.infoRow}>
              <View style={[styles.infoIcon, { backgroundColor: '#ecfccb' }]}><Feather name="watch" size={16} color="#65a30d" /></View>
              <View style={{ flex: 1 }}>
                <Text style={styles.infoTitle}>Smartwatch</Text>
                <Text style={styles.infoDesc}>Heart-rate fatigue, quick controls</Text>
              </View>
              <Feather name="chevron-right" size={16} color={muted} />
            </View>
          </View>
        </View>

        {/* Pair New Device Button */}
        <Pressable 
          style={({ pressed }) => [
            styles.pairButton,
            pressed && { opacity: 0.9, transform: [{ scale: 0.98 }] }
          ]}
          onPress={scanForDevices}
        >
          {isScanning ? (
            <ActivityIndicator size="small" color={ink} style={{ marginRight: 8 }} />
          ) : (
            <Feather name="plus" size={18} color={ink} style={{ marginRight: 8 }} />
          )}
          <Text style={styles.pairButtonText}>
            {isScanning ? "SCANNING NEARBY..." : "PAIR A NEW DEVICE"}
          </Text>
        </Pressable>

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
    fontSize: 11,
    color: greenBrand,
    letterSpacing: 2,
    marginBottom: 8,
  },
  title: {
    fontFamily: "Oswald_700Bold",
    fontSize: 36,
    color: ink,
    textTransform: "uppercase",
    lineHeight: 40,
    marginBottom: 12,
  },
  subtitle: {
    fontFamily: "Inter_400Regular",
    fontSize: 15,
    color: muted,
    lineHeight: 22,
    paddingRight: 10,
  },
  statsRow: {
    flexDirection: "row",
    gap: 12,
    marginBottom: 32,
  },
  statCard: {
    flex: 1,
    backgroundColor: paper,
    paddingVertical: 20,
    borderRadius: 20,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "rgba(17, 25, 35, 0.04)",
    shadowColor: ink,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.03,
    shadowRadius: 12,
  },
  statBigText: {
    fontFamily: "Oswald_700Bold",
    fontSize: 28,
    color: ink,
    marginBottom: 4,
  },
  statLabel: {
    fontFamily: "RobotoMono_500Medium",
    fontSize: 10,
    color: muted,
    letterSpacing: 2,
  },
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
  },
  sectionTitle: {
    fontFamily: "RobotoMono_500Medium",
    fontSize: 12,
    color: muted,
    letterSpacing: 2,
  },
  deviceCard: {
    backgroundColor: paper,
    borderRadius: 24,
    padding: 20,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: "rgba(17, 25, 35, 0.06)",
    shadowColor: ink,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.02,
    shadowRadius: 16,
  },
  deviceCardHeader: {
    flexDirection: "row",
    alignItems: "flex-start",
    marginBottom: 16,
  },
  deviceIconCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 16,
  },
  deviceInfo: {
    flex: 1,
  },
  deviceName: {
    fontFamily: "Oswald_700Bold",
    fontSize: 18,
    color: ink,
    textTransform: "uppercase",
    marginBottom: 2,
  },
  deviceSubtitle: {
    fontFamily: "Inter_400Regular",
    fontSize: 13,
    color: muted,
  },
  statusPill: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  statusPillText: {
    fontFamily: "RobotoMono_500Medium",
    fontSize: 9,
    letterSpacing: 1,
  },
  batteryRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 16,
    paddingLeft: 64, // align with text
    paddingRight: 12,
  },
  batteryTrack: {
    flex: 1,
    height: 4,
    backgroundColor: "#f1f5f9",
    borderRadius: 2,
    marginHorizontal: 12,
    overflow: "hidden",
  },
  batteryFill: {
    height: "100%",
    borderRadius: 2,
  },
  batteryText: {
    fontFamily: "RobotoMono_500Medium",
    fontSize: 11,
    color: ink,
  },
  actionButton: {
    backgroundColor: "#f8fafc",
    borderRadius: 16,
    paddingVertical: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
  },
  actionButtonText: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 14,
    color: ink,
  },
  infoBlock: {
    marginTop: 24,
  },
  infoKicker: {
    fontFamily: "RobotoMono_500Medium",
    fontSize: 11,
    color: muted,
    letterSpacing: 2,
    marginBottom: 12,
  },
  infoCard: {
    backgroundColor: paper,
    borderRadius: 24,
    padding: 20,
    borderWidth: 1,
    borderColor: "rgba(17, 25, 35, 0.04)",
  },
  infoRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  infoIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 16,
  },
  infoTitle: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 15,
    color: ink,
    marginBottom: 2,
  },
  infoDesc: {
    fontFamily: "Inter_400Regular",
    fontSize: 13,
    color: muted,
  },
  infoDivider: {
    height: 1,
    backgroundColor: "#f1f5f9",
    marginVertical: 16,
    marginLeft: 56,
  },
  emptyState: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 48,
    backgroundColor: paper,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: "rgba(17, 25, 35, 0.06)",
    borderStyle: "dashed",
    marginBottom: 16,
  },
  emptyTitle: {
    fontFamily: "Oswald_700Bold",
    fontSize: 18,
    color: ink,
    marginBottom: 4,
  },
  emptySubtitle: {
    fontFamily: "Inter_400Regular",
    fontSize: 13,
    color: muted,
    textAlign: "center",
    paddingHorizontal: 32,
  },
  scannedCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: paper,
    borderRadius: 20,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: "rgba(17, 25, 35, 0.04)",
  },
  pairButton: {
    backgroundColor: greenBrand,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 18,
    borderRadius: 100,
    marginTop: 16,
    shadowColor: greenBrand,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 16,
    elevation: 8,
  },
  pairButtonText: {
    fontFamily: "Oswald_700Bold",
    fontSize: 16,
    color: ink,
    letterSpacing: 0.5,
  }
});
