import { Feather, MaterialCommunityIcons, Ionicons, MaterialIcons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import React from "react";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useUser } from "../../context/UserContext";
import { getAuth } from "@react-native-firebase/auth";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useRouter } from "expo-router";
import { useBleManager, DeviceState } from "../../contexts/BleContext";
import { MASTER_ACHIEVEMENTS, TOTAL_ACHIEVEMENTS_COUNT } from "../../constants/achievements";

const accent = "#c7df00";
const ink = "#111923";
const muted = "#65707d";
const paper = "#ffffff";

export default function MeScreen() {
  const insets = useSafeAreaInsets();
  const { profile } = useUser();
  const { devices, getDeviceByType } = useBleManager();
  const router = useRouter();

  const handleSignOut = async () => {
    try {
      await AsyncStorage.multiRemove(["ridr_verified", "ridr_name", "ridr_phone"]);
      await getAuth().signOut();
      router.replace("/(onboarding)" as never);
    } catch (error) {
      console.error("Sign out error:", error);
    }
  };

  // Dynamic Device Logic
  const allDevices = Object.values(devices);
  const liveDevicesCount = allDevices.filter(d => d.status === "CONNECTED").length;
  
  let connectedDevicesSubtitle = "No devices added";
  if (allDevices.length > 0) {
    const deviceNames = allDevices.map(d => d.name).join(" · ");
    connectedDevicesSubtitle = deviceNames;
  }

  const bikeDevice = getDeviceByType("bike");
  
  // Dynamic Achievements Logic
  const earnedAchievementIds = new Set(profile?.achievements?.filter(a => a.earned).map(a => a.id) || []);
  const earnedCount = earnedAchievementIds.size;

  const renderIcon = (icon: string, family: string, size: number, color: string) => {
    if (family === "MaterialCommunityIcons") {
      return <MaterialCommunityIcons name={icon as any} size={size} color={color} />;
    } else if (family === "Ionicons") {
      return <Ionicons name={icon as any} size={size} color={color} />;
    }
    return <Feather name={icon as any} size={size} color={color} />;
  };

  return (
    <LinearGradient
      colors={["#eaf0c8", "#fafafa", "#fafafa"]}
      locations={[0, 0.4, 1]}
      style={[styles.container, { paddingTop: insets.top }]}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Header Row */}
        <View style={styles.headerRow}>
          <Text style={styles.headerKicker}>PROFILE</Text>
          <Pressable style={styles.settingsBtn}>
            <Feather name="settings" size={20} color={ink} />
          </Pressable>
        </View>

        {/* User Profile Card */}
        <View style={styles.profileCard}>
          <View style={styles.profileRow}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>{profile?.avatarInitials || "R"}</Text>
            </View>
            <View style={styles.profileInfo}>
              <Text style={styles.userName}>{profile?.userName || "RAHUL MEHTA"}</Text>
              <Text style={styles.userPhone}>{profile?.phoneNumber || "+91 98765 43210"}</Text>
            </View>
            <View style={styles.proBadge}>
              <Text style={styles.proBadgeText}>PRO</Text>
            </View>
          </View>
        </View>

        {/* Stats Row */}
        <View style={styles.statsRow}>
          <View style={styles.statCard}>
            <Text style={styles.statValue}>{profile?.totalKm?.toLocaleString() || "0"}</Text>
            <Text style={styles.statLabel}>TOTAL KM</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statValue}>{profile?.totalRides?.toLocaleString() || "0"}</Text>
            <Text style={styles.statLabel}>RIDES</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={[styles.statValue, { color: "#aab800" }]}>{profile?.avgScore || "0"}</Text>
            <Text style={styles.statLabel}>AVG SCORE</Text>
          </View>
        </View>

        {/* Bike Card */}
        <Pressable style={styles.deviceCard} onPress={() => router.push("/(devices)/devices" as never)}>
          <View style={[styles.deviceIconCircle, { backgroundColor: bikeDevice ? "rgba(255, 59, 59, 0.1)" : "#f5f5f0" }]}>
            <MaterialCommunityIcons name={bikeDevice ? "motorbike" : "motorbike"} size={24} color={bikeDevice ? "#ff3b3b" : muted} />
          </View>
          <View style={styles.deviceInfo}>
            <View style={styles.deviceTitleRow}>
              <Text style={styles.deviceTitle}>{bikeDevice ? bikeDevice.name.toUpperCase() : "NO BIKE ADDED"}</Text>
              {bikeDevice && (
                <View style={[styles.profileOnlyBadge, bikeDevice.status === "CONNECTED" && { backgroundColor: "rgba(0, 176, 96, 0.1)" }]}>
                  <Text style={[styles.profileOnlyText, bikeDevice.status === "CONNECTED" && { color: "#00b060" }]}>
                    {bikeDevice.status}
                  </Text>
                </View>
              )}
            </View>
            <Text style={styles.deviceDesc}>
              {bikeDevice ? "Paired bike module" : "Tap to pair a new motorcycle module"}
            </Text>
          </View>
          <Feather name="chevron-right" size={20} color={muted} />
        </Pressable>

        {/* Connected Devices Card */}
        <Pressable style={styles.deviceCard} onPress={() => router.push("/(devices)/devices" as never)}>
          <View style={[styles.deviceIconCircle, { backgroundColor: "rgba(0, 176, 96, 0.1)" }]}>
            <MaterialIcons name="devices-other" size={24} color="#00b060" />
          </View>
          <View style={styles.deviceInfo}>
            <Text style={styles.deviceTitle}>YOUR GEAR</Text>
            <Text style={styles.deviceDesc} numberOfLines={1}>{connectedDevicesSubtitle}</Text>
          </View>
          <View style={[styles.liveBadge, liveDevicesCount === 0 && { backgroundColor: "#f5f5f0" }]}>
            <Text style={[styles.liveBadgeText, liveDevicesCount === 0 && { color: muted }]}>
              {liveDevicesCount} LIVE
            </Text>
          </View>
        </Pressable>

        {/* Achievements Section */}
        <View style={styles.achievementsCard}>
          <View style={styles.achievementsHeader}>
            <Text style={styles.achievementsTitle}>ACHIEVEMENTS</Text>
            <Text style={styles.achievementsCount}>{earnedCount} <Text style={{ color: muted }}>/ {TOTAL_ACHIEVEMENTS_COUNT}</Text></Text>
          </View>
          
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.achievementsScroll}>
            {MASTER_ACHIEVEMENTS.map((badge, idx) => {
              const earned = earnedAchievementIds.has(badge.id);
              return (
                <View key={idx} style={styles.badgeItem}>
                  <View style={[styles.badgeIconInner, !earned && { backgroundColor: "#e0e0e0" }]}>
                    {renderIcon(badge.icon, badge.iconFamily, 24, earned ? ink : "#999")}
                  </View>
                  <Text style={[styles.badgeLabel, !earned && { color: muted }]} numberOfLines={1}>{badge.label}</Text>
                </View>
              );
            })}
          </ScrollView>
          <View style={styles.progressBarBg}>
            <View style={[styles.progressBarFill, { width: `${(earnedCount / TOTAL_ACHIEVEMENTS_COUNT) * 100}%` }]} />
          </View>
        </View>

        {/* Settings List */}
        <View style={styles.settingsListCard}>
          <Pressable style={styles.settingsRow}>
            <View style={styles.settingsIconCircle}>
              <Feather name="tool" size={18} color={ink} />
            </View>
            <Text style={styles.settingsRowText}>My bike & maintenance</Text>
            <Feather name="chevron-right" size={16} color={muted} />
          </Pressable>

          <View style={styles.separator} />

          <Pressable style={styles.settingsRow}>
            <View style={styles.settingsIconCircle}>
              <Feather name="bell" size={18} color={ink} />
            </View>
            <Text style={styles.settingsRowText}>Notifications</Text>
            <Feather name="chevron-right" size={16} color={muted} />
          </Pressable>

          <View style={styles.separator} />

          <Pressable style={styles.settingsRow}>
            <View style={styles.settingsIconCircle}>
              <Feather name="credit-card" size={18} color={ink} />
            </View>
            <Text style={styles.settingsRowText}>Subscription · Pro</Text>
            <Feather name="chevron-right" size={16} color={muted} />
          </Pressable>

          <View style={styles.separator} />

          <Pressable style={styles.settingsRow}>
            <View style={styles.settingsIconCircle}>
              <Feather name="shield" size={18} color={ink} />
            </View>
            <Text style={styles.settingsRowText}>Emergency contacts</Text>
            <Feather name="chevron-right" size={16} color={muted} />
          </Pressable>

          <View style={styles.separator} />

          <Pressable style={styles.settingsRow}>
            <View style={styles.settingsIconCircle}>
              <Feather name="help-circle" size={18} color={ink} />
            </View>
            <Text style={styles.settingsRowText}>Help & support</Text>
            <Feather name="chevron-right" size={16} color={muted} />
          </Pressable>
        </View>

        {/* Sign Out Button */}
        <Pressable style={styles.signOutBtn} onPress={handleSignOut}>
          <Feather name="log-out" size={18} color="#ff3b3b" style={{ marginRight: 8 }} />
          <Text style={styles.signOutBtnText}>Sign out</Text>
        </Pressable>

        {/* Footer */}
        <Text style={styles.footerText}>RIDR V1.0 · BETA</Text>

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
    paddingBottom: 120, // Tab bar padding
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 24,
    marginBottom: 24,
  },
  headerKicker: {
    fontFamily: "RobotoMono_500Medium",
    fontSize: 12,
    color: muted,
    letterSpacing: 2,
  },
  settingsBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: paper,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOpacity: 0.05,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
    borderWidth: 1,
    borderColor: "rgba(17,25,35,0.04)",
  },
  profileCard: {
    backgroundColor: paper,
    borderRadius: 24,
    padding: 24,
    borderWidth: 1,
    borderColor: "rgba(17, 25, 35, 0.08)",
    marginBottom: 16,
  },
  profileRow: {
    flexDirection: "row",
    alignItems: "flex-start",
  },
  avatar: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: accent,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 16,
  },
  avatarText: {
    fontFamily: "Oswald_700Bold",
    fontSize: 28,
    color: ink,
    marginTop: 4,
  },
  profileInfo: {
    flex: 1,
    justifyContent: "center",
    paddingTop: 4,
  },
  userName: {
    fontFamily: "Oswald_700Bold",
    fontSize: 20,
    color: ink,
    textTransform: "uppercase",
    letterSpacing: 0.5,
    marginBottom: 4,
  },
  userPhone: {
    fontFamily: "RobotoMono_500Medium",
    fontSize: 11,
    color: muted,
    letterSpacing: 1,
  },
  proBadge: {
    backgroundColor: "#eef2cc",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  proBadgeText: {
    fontFamily: "RobotoMono_500Medium",
    fontSize: 10,
    color: "#9cae00",
    letterSpacing: 1,
  },
  statsRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 12,
    marginBottom: 16,
  },
  statCard: {
    flex: 1,
    backgroundColor: paper,
    borderRadius: 20,
    padding: 16,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "rgba(17, 25, 35, 0.08)",
  },
  statValue: {
    fontFamily: "Oswald_700Bold",
    fontSize: 22,
    color: ink,
    marginBottom: 4,
  },
  statLabel: {
    fontFamily: "RobotoMono_500Medium",
    fontSize: 8,
    color: muted,
    letterSpacing: 1.5,
  },
  deviceCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: paper,
    borderRadius: 24,
    padding: 16,
    borderWidth: 1,
    borderColor: "rgba(17, 25, 35, 0.08)",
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
  deviceTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 4,
  },
  deviceTitle: {
    fontFamily: "Oswald_700Bold",
    fontSize: 16,
    color: ink,
    letterSpacing: 0.5,
  },
  profileOnlyBadge: {
    backgroundColor: "rgba(255, 59, 59, 0.1)",
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
    marginLeft: 8,
  },
  profileOnlyText: {
    fontFamily: "RobotoMono_500Medium",
    fontSize: 10,
    color: "#ff3b3b",
    letterSpacing: 1,
  },
  deviceDesc: {
    fontFamily: "Inter_400Regular",
    fontSize: 12,
    color: muted,
  },
  liveBadge: {
    backgroundColor: "rgba(0, 176, 96, 0.15)",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  liveBadgeText: {
    fontFamily: "RobotoMono_500Medium",
    fontSize: 10,
    color: "#00b060",
    letterSpacing: 1,
  },
  achievementsCard: {
    backgroundColor: paper,
    borderRadius: 24,
    padding: 24,
    borderWidth: 1,
    borderColor: "rgba(17, 25, 35, 0.08)",
    marginBottom: 16,
  },
  achievementsHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
  },
  achievementsTitle: {
    fontFamily: "RobotoMono_500Medium",
    fontSize: 10,
    color: muted,
    letterSpacing: 2,
  },
  achievementsCount: {
    fontFamily: "RobotoMono_500Medium",
    fontSize: 10,
    color: "#aab800",
    letterSpacing: 1,
  },
  achievementsScroll: {
    gap: 12,
    paddingBottom: 16,
  },
  emptyStateContainer: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 24,
    backgroundColor: "#f5f5f0",
    borderRadius: 20,
  },
  emptyStateText: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 14,
    color: ink,
    marginBottom: 4,
  },
  emptyStateSubtext: {
    fontFamily: "Inter_400Regular",
    fontSize: 12,
    color: muted,
  },
  badgeItem: {
    width: 104,
    height: 108,
    borderRadius: 24,
    backgroundColor: "#f5f5f0",
    alignItems: "center",
    justifyContent: "center",
    padding: 8,
  },
  badgeIconInner: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: accent,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 8,
  },
  badgeLabel: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 11,
    color: ink,
    textAlign: "center",
  },
  badgeItemPlaceholder: {
    width: 32,
    height: 108,
    borderRadius: 24,
    backgroundColor: "#f5f5f0",
  },
  progressBarBg: {
    height: 6,
    backgroundColor: "#f0f0f0",
    borderRadius: 3,
    marginTop: 8,
  },
  progressBarFill: {
    width: "30%",
    height: "100%",
    backgroundColor: "#c0c0c0",
    borderRadius: 3,
  },
  settingsListCard: {
    backgroundColor: paper,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: "rgba(17, 25, 35, 0.08)",
    marginBottom: 16,
    overflow: "hidden",
  },
  settingsRow: {
    flexDirection: "row",
    alignItems: "center",
    padding: 16,
  },
  settingsIconCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#f5f5f0",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 16,
  },
  settingsRowText: {
    flex: 1,
    fontFamily: "Inter_600SemiBold",
    fontSize: 14,
    color: ink,
  },
  separator: {
    height: 1,
    backgroundColor: "rgba(17, 25, 35, 0.04)",
    marginLeft: 72,
  },
  signOutBtn: {
    flexDirection: "row",
    height: 56,
    borderRadius: 28,
    borderWidth: 1,
    borderColor: "rgba(255, 59, 59, 0.2)",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: paper,
    marginBottom: 24,
  },
  signOutBtnText: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 15,
    color: "#ff3b3b",
  },
  footerText: {
    fontFamily: "RobotoMono_500Medium",
    fontSize: 10,
    color: muted,
    letterSpacing: 2,
    textAlign: "center",
  },
});
