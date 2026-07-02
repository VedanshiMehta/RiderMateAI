import React, { useEffect, useState, useMemo } from "react";
import AsyncStorage from '@react-native-async-storage/async-storage';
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
  Alert
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const { width } = Dimensions.get("window");

const ink = "#111923";
const muted = "#65707d";
const paper = "#ffffff";
const orange = "#ea580c";
const greenDark = "#16a34a";
const kickerGreen = "#b6cc00";
const red = "#e12b38";
const redLight = "#fbd2d5";
const cardBg = "#f3f1eb";

export default function MaintenanceScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();

  const [nearMisses, setNearMisses] = useState<any[]>([]);
  const [serviceOffset, setServiceOffset] = useState({ km: 0, brakes: 0, swerves: 0, date: "No service logged yet", saved: 0, batteryReset: false });

  useEffect(() => {
    AsyncStorage.getItem('@near_misses').then(str => {
      if (str) setNearMisses(JSON.parse(str));
    });
    AsyncStorage.getItem('@service_reset_offset').then(str => {
      if (str) setServiceOffset(JSON.parse(str));
    });
  }, []);

  const getHealthColor = (health: number) => {
    if (health > 70) return greenDark;
    if (health > 40) return orange;
    return red;
  };

  const getIcon = (name: string) => {
    if (name.includes("Brake")) return "disc";
    if (name.includes("oil")) return "droplet";
    if (name.includes("Chain")) return "target";
    if (name.includes("Battery")) return "battery";
    return "loader";
  };

  const stats = useMemo(() => {
    const hardBrakes = nearMisses.filter(e => e.type === 'Hard Brake').length;
    const swerves = nearMisses.filter(e => e.type === 'Swerve').length;
    
    const absoluteTotalKm = 8420; // Mocked starting total KM
    
    // APPLY REPAIR OFFSET MAGIC
    const activeKm = Math.max(0, absoluteTotalKm - serviceOffset.km);
    const activeBrakes = Math.max(0, hardBrakes - serviceOffset.brakes);
    const activeSwerves = Math.max(0, swerves - serviceOffset.swerves);
    
    // MATHEMATICAL PREDICTIVE WEAR
    let frontBrake = 100 - (activeKm / 150) - (activeBrakes * 4.5);
    if (frontBrake < 0) frontBrake = 0;
    
    let rearBrake = 100 - (activeKm / 200) - (activeBrakes * 1.5);
    if (rearBrake < 0) rearBrake = 0;
    
    let chain = 100 - (activeKm / 350) - (activeSwerves * 2.0);
    if (chain < 0) chain = 0;
    
    let oil = 100 - (activeKm / 200); 
    if (oil < 0) oil = 0;
    
    let tyres = 100 - (activeKm / 400) - (activeSwerves * 3.0);
    if (tyres < 0) tyres = 0;
    
    const batteryHealth = serviceOffset.batteryReset ? 100 : 31;
    
    const components = [
      { id: 'front_brake', name: 'Brake pads · front', health: Math.round(frontBrake), color: getHealthColor(frontBrake) },
      { id: 'rear_brake', name: 'Brake pads · rear', health: Math.round(rearBrake), color: getHealthColor(rearBrake) },
      { id: 'chain', name: 'Chain & sprocket', health: Math.round(chain), color: getHealthColor(chain) },
      { id: 'battery', name: 'Battery', health: batteryHealth, color: getHealthColor(batteryHealth) },
      { id: 'oil', name: 'Engine oil', health: Math.round(oil), color: getHealthColor(oil) },
      { id: 'tyres', name: 'Tyres', health: Math.round(tyres), color: getHealthColor(tyres) },
    ];
    
    const upcoming = components.filter(c => c.health < 45).sort((a,b) => a.health - b.health);
    
    return { components, upcoming, totalKm: absoluteTotalKm, savedRs: serviceOffset.saved, lastService: serviceOffset.date };
  }, [nearMisses, serviceOffset]);

  const handleBookService = () => {
    if (stats.upcoming.length === 0) {
      Alert.alert("All Good", "Your bike is in perfect condition. No service needed!");
      return;
    }

    const itemsToFix = stats.upcoming.map(c => c.name).join(' and ');
    
    Alert.alert(
      "Book Service",
      `Do you want to book a home service to replace your ${itemsToFix}?`,
      [
        { text: "Cancel", style: "cancel" },
        { 
          text: "Confirm Booking", 
          onPress: async () => {
            const newOffset = {
              km: 8420, // Match the absoluteTotalKm
              brakes: nearMisses.filter(e => e.type === 'Hard Brake').length,
              swerves: nearMisses.filter(e => e.type === 'Swerve').length,
              date: "Scheduled: Tomorrow 10 AM",
              saved: serviceOffset.saved + 2400,
              batteryReset: true
            };
            
            await AsyncStorage.setItem('@service_reset_offset', JSON.stringify(newOffset));
            setServiceOffset(newOffset);
            
            Alert.alert("Booking Confirmed!", "Our mechanic will arrive tomorrow at 10 AM. Your component health estimates have been reset to 100%.");
          }
        }
      ]
    );
  };

  return (
    <View style={styles.container}>
      <LinearGradient
        colors={["#fdebdc", "#ffffff"]}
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
          <Text style={styles.kicker}>SERVICE · PREDICTIVE</Text>
          <Text style={styles.title}>SERVICE WHEN NEEDED.</Text>
          <Text style={styles.subtitle}>
            Forget the 5000 km myth — we predict wear from your actual riding patterns.
          </Text>
        </View>

        {/* Component Health Card */}
        <View style={styles.breakdownCard}>
          <Text style={[styles.cardHeaderSmall, { marginBottom: 24 }]}>COMPONENT HEALTH</Text>

          {stats.components.map((comp, idx) => (
            <View key={comp.id} style={[styles.metricRow, idx === stats.components.length - 1 && { marginBottom: 0 }]}>
              <View style={styles.metricHeader}>
                <Text style={styles.metricTitle}>{comp.name}</Text>
                <Text style={styles.metricValue}>{comp.health}/100</Text>
              </View>
              <View style={styles.progressTrack}>
                <View style={[styles.progressFill, { width: `${comp.health}%`, backgroundColor: comp.color }]} />
              </View>
            </View>
          ))}
        </View>

        {/* Battery Alert Card */}
        <View style={styles.alertCard}>
          <View style={styles.alertHeaderRow}>
            <View style={styles.batteryIconCircle}>
              <Feather name="battery" size={20} color={red} />
            </View>
            <Text style={styles.alertTitle}>BATTERY LIKELY TO FAIL</Text>
          </View>
          
          <Text style={styles.alertDesc}>
            Cranking voltage dropped 14% in 3 weeks. Replace within 2-3 weeks.
          </Text>

          <Pressable style={styles.alertButton} onPress={handleBookService}>
            <Text style={styles.alertButtonText}>Book service</Text>
          </Pressable>
        </View>

        {/* Upcoming List Card */}
        <View style={styles.upcomingCard}>
          <Text style={[styles.cardHeaderSmall, { marginBottom: 20 }]}>UPCOMING</Text>

          {stats.upcoming.length === 0 && (
            <Text style={{ fontFamily: "RobotoMono_500Medium", color: muted, fontSize: 13 }}>
              Everything looks good! No components due soon.
            </Text>
          )}

          {stats.upcoming.map((comp, idx) => {
            const iconName = getIcon(comp.name);
            return (
              <View key={comp.id} style={[styles.upcomingRow, idx === stats.upcoming.length - 1 && { marginBottom: 0 }]}>
                <View style={[styles.upcomingIconCircle, { backgroundColor: `${comp.color}20` }]}>
                  {iconName === 'target' ? (
                    <MaterialCommunityIcons name="target" size={18} color={comp.color} />
                  ) : (
                    <Feather name={iconName as any} size={18} color={comp.color} />
                  )}
                </View>
                <View style={styles.upcomingTextContainer}>
                  <Text style={styles.upcomingTitle}>{comp.name}</Text>
                  <Text style={styles.upcomingSubtitle}>Health critically low</Text>
                </View>
                <Text style={styles.upcomingValue}>{comp.health}%</Text>
              </View>
            );
          })}
        </View>

        {/* Stats Row */}
        <View style={styles.statsRow}>
          <View style={styles.statCard}>
            <Text style={styles.statBigText}>{stats.totalKm.toLocaleString()}</Text>
            <Text style={styles.statLabel}>KM ON BIKE</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={[styles.statBigText, { color: orange }]}>{stats.upcoming.length}</Text>
            <Text style={styles.statLabel}>DUE SOON</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={[styles.statBigText, { color: greenDark }]}>₹{stats.savedRs}K</Text>
            <Text style={styles.statLabel}>SAVED</Text>
          </View>
        </View>

        {/* Service History Card */}
        <View style={styles.historyCard}>
          <View style={styles.historyRow}>
            <View style={[styles.upcomingIconCircle, { backgroundColor: "rgba(182, 204, 0, 0.2)" }]}>
              <Feather name="settings" size={18} color={kickerGreen} />
            </View>
            <View style={styles.upcomingTextContainer}>
              <Text style={styles.upcomingTitle}>Service history</Text>
              <Text style={styles.upcomingSubtitle}>Last visit: {stats.lastService}</Text>
            </View>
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
  cardHeaderSmall: {
    fontFamily: "RobotoMono_500Medium",
    fontSize: 11,
    color: muted,
    letterSpacing: 2,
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
    marginBottom: 24,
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
  alertCard: {
    backgroundColor: "#fffafa",
    borderRadius: 32,
    padding: 24,
    marginBottom: 24,
    borderWidth: 1,
    borderColor: "#ffccd0",
  },
  alertHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 16,
  },
  batteryIconCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: redLight,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },
  alertTitle: {
    fontFamily: "Oswald_700Bold",
    fontSize: 20,
    color: red,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  alertDesc: {
    fontFamily: "Inter_400Regular",
    fontSize: 15,
    color: muted,
    lineHeight: 22,
    marginBottom: 24,
  },
  alertButton: {
    backgroundColor: red,
    borderRadius: 30,
    paddingVertical: 16,
    alignItems: "center",
  },
  alertButtonText: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 15,
    color: paper,
  },
  upcomingCard: {
    backgroundColor: paper,
    borderRadius: 24,
    padding: 24,
    marginBottom: 24,
    borderWidth: 1,
    borderColor: "rgba(17, 25, 35, 0.08)",
  },
  upcomingRow: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: cardBg,
    padding: 16,
    borderRadius: 20,
    marginBottom: 12,
  },
  upcomingIconCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 16,
  },
  upcomingTextContainer: {
    flex: 1,
  },
  upcomingTitle: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 14,
    color: ink,
    marginBottom: 4,
  },
  upcomingSubtitle: {
    fontFamily: "Inter_400Regular",
    fontSize: 13,
    color: muted,
  },
  upcomingValue: {
    fontFamily: "RobotoMono_500Medium",
    fontSize: 12,
    color: ink,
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
    color: ink,
    marginBottom: 8,
  },
  statLabel: {
    fontFamily: "RobotoMono_500Medium",
    fontSize: 9,
    color: muted,
    letterSpacing: 1,
  },
  historyCard: {
    backgroundColor: cardBg,
    borderRadius: 24,
    padding: 20,
  },
  historyRow: {
    flexDirection: "row",
    alignItems: "center",
  },
});
