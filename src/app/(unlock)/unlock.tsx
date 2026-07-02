import { Feather, Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import {
  collection,
  getFirestore,
  limit,
  onSnapshot,
  orderBy,
  query,
} from "@react-native-firebase/firestore";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ICONS } from "../../constants/icons";
import { useAuth } from "../../context/AuthContext";
import { useUser } from "../../context/UserContext";
import {
  logActivity,
  updateIgnitionLock,
  updateImmobiliser,
} from "../../services/userService";

const accent = "#c7df00";
const primaryGreen = "#00a859";
const lockedGreen = "#8db000";
const ink = "#111923";
const muted = "#65707d";
const paper = "#ffffff";
const surface = "#f4f3ef"; // Light beige for cards

export default function UnlockScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { profile } = useUser();
  const { user } = useAuth();

  // Real-time state from Firestore
  const isUnlocked = !profile?.isIgnitionLocked;
  const isImmobilised = profile?.isImmobilised ?? false;

  const [isProcessing, setIsProcessing] = useState(false);

  // Dynamic activity history state
  const [activities, setActivities] = useState<any[]>([]);

  useEffect(() => {
    if (!user) return;

    const db = getFirestore();
    const activitiesRef = collection(db, "users", user.uid, "activities");
    const q = query(activitiesRef, orderBy("createdAt", "desc"), limit(10));

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const fetchedActivities = snapshot.docs.map((doc) => ({
          id: doc.id,
          ...doc.data(),
        }));
        setActivities(fetchedActivities);
      },
      (error) => {
        console.error("Error fetching activities:", error);
      },
    );

    return () => unsubscribe();
  }, [user]);

  const handleToggleLock = async () => {
    if (isProcessing || !user) return;
    setIsProcessing(true);

    try {
      // Tell Firestore to update the ignition lock state for this user's bike
      await updateIgnitionLock(user.uid, isUnlocked);

      // Log the new activity persistently to Firestore
      const newActivity = {
        type: isUnlocked ? "locked" : "unlocked",
        title: isUnlocked ? "Locked" : "Unlocked by you",
        subtitle: "Just now · mobile",
        iconProvider: isUnlocked ? "ICONS" : "Ionicons",
        iconName: isUnlocked ? "PowerOff" : "key-outline",
        iconColor: isUnlocked ? "#8db000" : "#2b823e",
        bgColor: isUnlocked ? "#e8ede6" : "#d2ebd4",
        rotation: isUnlocked ? "0deg" : "0deg", // Keep rotation static
      };

      await logActivity(user.uid, newActivity);
    } catch (error) {
      console.error("Failed to toggle lock:", error);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleToggleImmobiliser = () => {
    if (isProcessing || !user) return;

    if (isImmobilised) {
      // Re-activate engine
      Alert.alert(
        "Re-activate Engine",
        "Are you sure you want to re-activate the engine?",
        [
          { text: "Cancel", style: "cancel" },
          {
            text: "Re-activate",
            style: "default",
            onPress: async () => {
              try {
                await updateImmobiliser(user.uid, false);
                await logActivity(user.uid, {
                  type: "engine",
                  title: "Engine Re-activated",
                  subtitle: "Remote command",
                  iconProvider: "MaterialCommunityIcons",
                  iconName: "engine-outline",
                  iconColor: "#8c9e00",
                  bgColor: "#eaefbc",
                  rotation: "0deg",
                });
              } catch (error) {
                console.error("Failed to re-activate engine:", error);
              }
            },
          },
        ],
      );
    } else {
      // Kill engine
      Alert.alert(
        "Kill Ignition",
        "WARNING: This will instantly cut power to the starter motor and immobilise the motorcycle. Use only in emergencies.",
        [
          { text: "Cancel", style: "cancel" },
          {
            text: "Kill Engine",
            style: "destructive",
            onPress: async () => {
              try {
                await updateImmobiliser(user.uid, true);
                await logActivity(user.uid, {
                  type: "immobilised",
                  title: "Ignition Killed",
                  subtitle: "Remote immobiliser active",
                  iconProvider: "ICONS",
                  iconName: "PowerOff",
                  iconColor: "#ef5350",
                  bgColor: "#ffebee",
                  rotation: "0deg",
                });
              } catch (error) {
                console.error("Failed to kill ignition:", error);
              }
            },
          },
        ],
      );
    }
  };

  return (
    <View style={styles.container}>
      <LinearGradient
        colors={
          isUnlocked
            ? ["#d5edd8", "#f0f8f1", "#ffffff"]
            : ["#e8ede6", "#f4f5f2", "#ffffff"]
        }
        locations={[0, 0.3, 1]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          { paddingTop: insets.top + 20, paddingBottom: insets.bottom + 40 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={styles.header}>
          <Pressable style={styles.backBtn} onPress={() => router.back()}>
            <Feather name="arrow-left" size={20} color={ink} />
          </Pressable>
          <Text style={styles.headerLogo}>RIDR</Text>
        </View>

        {/* Hero Section */}
        <View style={styles.heroSection}>
          <Text style={styles.kicker}>HARDWARE · KEY</Text>
          <Text style={styles.title}>YOUR PHONE IS THE KEY.</Text>
          <Text style={styles.subtitle}>
            Unlock, immobilise and geo-fence your Bullet — like premium
            connected cars.
          </Text>
        </View>

        {/* Main Status Card */}
        <View style={[styles.statusCard, { overflow: "hidden" }]}>
          <LinearGradient
            colors={
              isUnlocked
                ? ["#d5eedb", "#f7faf3", "#ffffff"]
                : ["#c5dc6a", "#f4f5f2", "#ffffff"]
            }
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={StyleSheet.absoluteFill}
          />
          <View style={styles.keyContainer}>
            {/* Outer Pulse Ring */}
            <View
              style={[
                styles.pulseRing,
                !isUnlocked && { borderColor: "rgba(141, 176, 0, 0.2)" },
              ]}
            />
            {/* Key Button */}
            <View
              style={[
                styles.keyCircle,
                !isUnlocked && {
                  backgroundColor: lockedGreen,
                  shadowColor: lockedGreen,
                },
              ]}
            >
              {isUnlocked ? (
                <Ionicons name="key-outline" size={36} color={paper} />
              ) : (
                <ICONS.PowerOff size={32} color={paper} />
              )}
            </View>
          </View>
          <Text
            style={[styles.statusTitle, !isUnlocked && { color: lockedGreen }]}
          >
            {isUnlocked ? "BIKE UNLOCKED" : "BIKE LOCKED"}
          </Text>
          <Text style={styles.statusSubtitle}>
            Royal Enfield Classic 350 · MH-04-XX-1247
          </Text>
          <Pressable
            style={[
              styles.lockBtn,
              { backgroundColor: isUnlocked ? primaryGreen : lockedGreen },
            ]}
            onPress={handleToggleLock}
          >
            {isProcessing ? (
              <ActivityIndicator color={paper} />
            ) : (
              <Text style={styles.lockBtnText}>
                {isUnlocked ? "LOCK NOW" : "UNLOCK NOW"}
              </Text>
            )}
          </Pressable>
        </View>

        {/* Quick Controls */}
        <View style={styles.section}>
          <Text style={styles.sectionHeader}>QUICK CONTROLS</Text>
          <View style={styles.gridContainer}>
            <Pressable
              style={[
                styles.gridCard,
                isImmobilised && {
                  backgroundColor: "#ffebee",
                  borderColor: "rgba(239, 83, 80, 0.2)",
                },
              ]}
              onPress={handleToggleImmobiliser}
            >
              <View style={styles.gridIcon}>
                <ICONS.PowerOff size={22} color="#ef5350" />
              </View>
              <Text style={styles.gridTitle}>
                {isImmobilised ? "ENGINE KILLED" : "KILL IGNITION"}
              </Text>
              <Text style={styles.gridSubtitle}>
                {isImmobilised ? "Tap to re-activate" : "Remote immobiliser"}
              </Text>
            </Pressable>
            <Pressable
              style={styles.gridCard}
              onPress={() => router.push("/(unlock)/find-bike")}
            >
              <Ionicons
                name="location-outline"
                size={22}
                color="#b4cc00"
                style={styles.gridIcon}
              />
              <Text style={styles.gridTitle}>FIND MY BIKE</Text>
              <Text style={styles.gridSubtitle}>Last seen 2 min ago</Text>
            </Pressable>
            <Pressable
              style={styles.gridCard}
              onPress={() => router.push("/(unlock)/geo-fence")}
            >
              <MaterialCommunityIcons
                name="shield-check-outline"
                size={22}
                color={primaryGreen}
                style={styles.gridIcon}
              />
              <Text style={styles.gridTitle}>GEO-FENCE</Text>
              <Text style={styles.gridSubtitle}>500m around home</Text>
            </Pressable>
            <Pressable
              style={styles.gridCard}
              onPress={() => router.push("/(unlock)/share-key")}
            >
              <Ionicons
                name="people-outline"
                size={22}
                color="#ff7043"
                style={styles.gridIcon}
              />
              <Text style={styles.gridTitle}>SHARE KEY</Text>
              <Text style={styles.gridSubtitle}>2 trusted riders</Text>
            </Pressable>
          </View>
        </View>

        {/* Activity List */}
        <View style={styles.section}>
          <Text style={styles.sectionHeader}>ACTIVITY</Text>
          <View style={styles.listContainer}>
            {activities.length === 0 ? (
              <View style={styles.emptyState}>
                <Ionicons
                  name="time-outline"
                  size={32}
                  color={muted}
                  style={{ marginBottom: 12, opacity: 0.5 }}
                />
                <Text style={styles.emptyStateTitle}>No Activity Yet</Text>
                <Text style={styles.emptyStateText}>
                  Your lock and unlock history will appear here.
                </Text>
              </View>
            ) : (
              activities.map((activity) => (
                <View key={activity.id} style={styles.listCard}>
                  <View
                    style={[
                      styles.iconCircle,
                      { backgroundColor: activity.bgColor },
                    ]}
                  >
                    {activity.iconProvider === "Feather" && (
                      <Feather
                        name={activity.iconName as any}
                        size={16}
                        color={activity.iconColor}
                        style={{ transform: [{ rotate: activity.rotation }] }}
                      />
                    )}
                    {activity.iconProvider === "Ionicons" && (
                      <Ionicons
                        name={activity.iconName as any}
                        size={18}
                        color={activity.iconColor}
                        style={{ transform: [{ rotate: activity.rotation }] }}
                      />
                    )}
                    {activity.iconProvider === "MaterialCommunityIcons" && (
                      <MaterialCommunityIcons
                        name={activity.iconName as any}
                        size={18}
                        color={activity.iconColor}
                      />
                    )}
                    {activity.iconProvider === "ICONS" &&
                      activity.iconName === "PowerOff" && (
                        <ICONS.PowerOff size={16} color={activity.iconColor} />
                      )}
                  </View>
                  <View style={styles.listTextContainer}>
                    <Text style={styles.listTitle}>{activity.title}</Text>
                    {activity.subtitle && (
                      <Text style={styles.listSubtitle}>
                        {activity.subtitle}
                      </Text>
                    )}
                  </View>
                </View>
              ))
            )}
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#ffffff",
  },
  scrollContent: {
    paddingHorizontal: 20,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 32,
  },
  backBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: paper,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOpacity: 0.05,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 3,
    borderWidth: 1,
    borderColor: "rgba(17, 25, 35, 0.04)",
  },
  headerLogo: {
    fontFamily: "RobotoMono_500Medium",
    fontSize: 12,
    color: muted,
    letterSpacing: 2,
  },
  heroSection: {
    marginBottom: 32,
  },
  kicker: {
    fontFamily: "RobotoMono_500Medium",
    fontSize: 10,
    color: "#b0c200",
    letterSpacing: 2,
    marginBottom: 12,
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
  statusCard: {
    borderRadius: 24,
    paddingVertical: 40,
    paddingHorizontal: 24,
    alignItems: "center",
    marginBottom: 32,
    borderWidth: 1,
    borderColor: "rgba(17, 25, 35, 0.08)",
  },
  keyContainer: {
    width: 160,
    height: 160,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 24,
    position: "relative",
  },
  pulseRing: {
    position: "absolute",
    width: 140,
    height: 140,
    borderRadius: 70,
    borderWidth: 2,
    borderColor: "rgba(0, 168, 89, 0.3)",
    backgroundColor: "#f8f9f3", // Creamy white color as requested
  },
  keyCircle: {
    width: 104,
    height: 104,
    borderRadius: 52,
    backgroundColor: primaryGreen,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: primaryGreen,
    shadowOpacity: 0.3,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 8,
  },
  statusTitle: {
    fontFamily: "Oswald_700Bold",
    fontSize: 22,
    color: primaryGreen,
    marginBottom: 8,
    letterSpacing: 0.5,
  },
  statusSubtitle: {
    fontFamily: "Inter_400Regular",
    fontSize: 12,
    color: muted,
    marginBottom: 32,
  },
  lockBtn: {
    width: "100%",
    backgroundColor: primaryGreen,
    borderRadius: 28,
    paddingVertical: 18,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: primaryGreen,
    shadowOpacity: 0.2,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 4,
  },
  lockBtnText: {
    fontFamily: "Oswald_700Bold",
    fontSize: 16,
    color: paper,
    letterSpacing: 0.5,
  },
  section: {
    marginBottom: 32,
    backgroundColor: paper,
    borderRadius: 24,
    padding: 24,
    borderWidth: 1,
    borderColor: "rgba(17, 25, 35, 0.08)",
  },
  sectionHeader: {
    fontFamily: "RobotoMono_500Medium",
    fontSize: 10,
    color: muted,
    letterSpacing: 2,
    marginBottom: 20,
    textTransform: "uppercase",
  },
  gridContainer: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    rowGap: 16,
  },
  gridCard: {
    width: "48%",
    backgroundColor: surface,
    borderRadius: 20,
    padding: 16,
  },
  gridIcon: {
    marginBottom: 16,
  },
  gridTitle: {
    fontFamily: "Oswald_700Bold",
    fontSize: 14,
    color: ink,
    marginBottom: 4,
    letterSpacing: 0.3,
  },
  gridSubtitle: {
    fontFamily: "Inter_400Regular",
    fontSize: 11,
    color: muted,
  },
  emptyState: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 40,
    backgroundColor: surface,
    borderRadius: 20,
  },
  emptyStateTitle: {
    fontFamily: "Oswald_700Bold",
    fontSize: 16,
    color: ink,
    marginBottom: 4,
    textTransform: "uppercase",
  },
  emptyStateText: {
    fontFamily: "Inter_400Regular",
    fontSize: 12,
    color: muted,
    textAlign: "center",
  },
  listContainer: {
    gap: 12,
  },
  listCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: surface,
    padding: 16,
    borderRadius: 20,
  },
  iconCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 16,
  },
  listTextContainer: {
    flex: 1,
  },
  listTitle: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 14,
    color: ink,
  },
  listSubtitle: {
    fontFamily: "Inter_400Regular",
    fontSize: 12,
    color: muted,
    marginTop: 2,
  },
});
