import { Feather, MaterialCommunityIcons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import React, { useEffect, useState } from "react";
import {
  Dimensions,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  ActivityIndicator
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Camera, useCameraDevice, useCameraPermission } from "react-native-vision-camera";
import { useFaceDetectorOutput } from "react-native-vision-camera-face-detector";
import { Worklets } from "react-native-worklets-core";
import { useFatigueAI } from "../../hooks/useFatigueAI";
import { fetchNearbyPlaces, PlaceResult } from "../../services/placesService";
import { useLocation } from "../../context/LocationContext";

const { width } = Dimensions.get("window");

const ink = "#111923";
const muted = "#65707d";
const paper = "#ffffff";
const orange = "#f97316";
const orangeDark = "#ea580c";
const red = "#dc2626";
const cardBg = "#f3f1eb"; // Lighter warm grey to match mockups
const kickerGreen = "#b6cc00";

export default function FatigueScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { location } = useLocation();

  const [suggestedSpots, setSuggestedSpots] = useState<PlaceResult[]>([]);
  const [loadingSpots, setLoadingSpots] = useState(false);
  const nearestRestStop = suggestedSpots[0] || null;

  // Fatigue AI tracking hook
  const { alertnessScore, yawnCount, isMicroSleeping, isMoving, rideDurationSec, handleFaceDetected, timelineEvents, eyeClosureRate, isRideActive, startRide } = useFatigueAI();

  // Camera setup
  const { hasPermission, requestPermission } = useCameraPermission();
  const device = useCameraDevice("front");

  useEffect(() => {
    if (!hasPermission) {
      requestPermission();
    }
  }, [hasPermission]);
  
  // Wrap the JS callback to safely call it from the Worklet thread
  const handleFaceDetectedJS = Worklets.createRunOnJS(handleFaceDetected);

  // Vision Camera V5 ML Kit Face Detector Output
  const faceOutput = useFaceDetectorOutput({
    performanceMode: 'fast',
    classificationMode: 'all',
    contourMode: 'all',
    onFacesDetected: (faces: any) => {
      'worklet';
      if (faces.length > 0) {
        const face = faces[0];
        const leftEyeOpen = face.leftEyeOpenProbability || 1;
        const rightEyeOpen = face.rightEyeOpenProbability || 1;
        const isSmiling = face.smilingProbability || 0;
        
        // Pass data to hook state via worklet-safe JS bridge
        handleFaceDetectedJS(leftEyeOpen, rightEyeOpen, isSmiling);
      }
    }
  });

  useEffect(() => {
    // Pre-fetch suggested rest stops right away
    if (location?.coords && suggestedSpots.length === 0 && !loadingSpots) {
      setLoadingSpots(true);
      fetchNearbyPlaces(location.coords.latitude, location.coords.longitude, "cafe")
        .then(places => {
          setSuggestedSpots(places);
        })
        .finally(() => setLoadingSpots(false));
    }
  }, [location, suggestedSpots.length, loadingSpots]);

  const formatRideDuration = (sec: number) => {
    const hrs = Math.floor(sec / 3600);
    const mins = Math.floor((sec % 3600) / 60);
    if (hrs > 0) return `${hrs}h ${mins}m`;
    return `${mins}m`;
  };

  const formatRideDurationDigital = (sec: number) => {
    const hrs = Math.floor(sec / 3600);
    const mins = Math.floor((sec % 3600) / 60).toString().padStart(2, '0');
    return `${hrs}:${mins}`;
  };

  return (
    <View style={styles.container}>
      <LinearGradient
        colors={["#fce4d4", "#ffffff"]}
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
          <Text style={styles.kicker}>SAFETY · FATIGUE</Text>
          <Text style={styles.title}>STAY AWAKE.</Text>
          <Text style={styles.subtitle}>
            Camera, helmet & smartwatch signals fused to catch micro-sleep before it happens.
          </Text>
        </View>

        {/* Take a Break Card */}
        <View style={styles.alertCard}>
          <View style={styles.alertHeaderRow}>
            <View style={styles.moonIconCircle}>
              <Feather name="moon" size={20} color={orange} />
            </View>
            <Text style={styles.alertTitle}>TAKE A BREAK</Text>
          </View>
          
          <Text style={styles.alertDesc}>
            You've been riding for <Text style={styles.alertDescBold}>{formatRideDuration(rideDurationSec)}</Text>. Eye-closure rate up <Text style={styles.alertDescBold}>{eyeClosureRate}%</Text>.
          </Text>

          <Pressable style={styles.alertButton}>
            {loadingSpots ? (
              <ActivityIndicator color={paper} size="small" />
            ) : nearestRestStop ? (
              <Text style={styles.alertButtonText}>Find {nearestRestStop.name} · {nearestRestStop.distanceKm} km</Text>
            ) : (
              <Text style={styles.alertButtonText}>Find rest stop · 4 km</Text>
            )}
          </Pressable>
        </View>

        {/* Stats Row */}
        <View style={styles.statsRow}>
          <Pressable 
            style={[styles.statCard, !isRideActive && { backgroundColor: "rgba(249, 115, 22, 0.15)" }]} 
            onPress={startRide}
            disabled={isRideActive}
          >
            <Text style={[styles.statBigText, { color: orangeDark }]}>{formatRideDurationDigital(rideDurationSec)}</Text>
            <Text style={styles.statLabel}>{isRideActive ? "RIDING" : "START RIDE"}</Text>
          </Pressable>
          <View style={styles.statCard}>
            <Text style={styles.statBigText}>{Math.round(alertnessScore)}</Text>
            <Text style={styles.statLabel}>ALERTNESS</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={[styles.statBigText, { color: red }]}>{yawnCount}</Text>
            <Text style={styles.statLabel}>YAWNS</Text>
          </View>
        </View>

        {/* Live Signals Card */}
        <View style={styles.signalsCard}>
          <Text style={styles.cardHeaderSmall}>LIVE SIGNALS</Text>

          {/* Hidden Camera purely for ML processing (no preview needed, but component must exist) */}
          {device && hasPermission && (
            <View style={{ width: 1, height: 1, opacity: 0, overflow: 'hidden' }}>
              <Camera
                device={device}
                isActive={true}
                outputs={[faceOutput]}
                onError={(e) => console.log("Camera error:", e)}
              />
            </View>
          )}

          <View style={[styles.signalRow, isMicroSleeping && { backgroundColor: "#fee2e2" }]}>
            <View style={[styles.signalIconCircle, { backgroundColor: isMicroSleeping ? "#fca5a5" : "rgba(182, 204, 0, 0.2)" }]}>
              <Feather name="camera" size={18} color={isMicroSleeping ? "#991b1b" : "#9cae00"} />
            </View>
            <View style={styles.signalTextContainer}>
              <Text style={styles.signalTitle}>Phone camera</Text>
              <Text style={[styles.signalSubtitle, isMicroSleeping && { color: "#991b1b" }]}>
                {isMicroSleeping ? "EYES CLOSED! ALERT" : "Eye-tracking active"}
              </Text>
            </View>
          </View>

          <View style={styles.signalRow}>
            <View style={[styles.signalIconCircle, { backgroundColor: isMoving ? "rgba(182, 204, 0, 0.2)" : "#f1f5f9" }]}>
              <Feather name="activity" size={18} color={isMoving ? "#9cae00" : "#94a3b8"} />
            </View>
            <View style={styles.signalTextContainer}>
              <Text style={styles.signalTitle}>Motion Sensor</Text>
              <Text style={styles.signalSubtitle}>
                {isMoving ? "Rider is moving" : "Rider is stationary"}
              </Text>
            </View>
          </View>

          {/* Signal 2: Helmet Cam */}
          <View style={styles.signalRow}>
            <View style={[styles.signalIconCircle, { backgroundColor: "rgba(182, 204, 0, 0.2)" }]}>
              <Feather name="eye" size={18} color="#9cae00" />
            </View>
            <View style={styles.signalTextContainer}>
              <Text style={styles.signalTitle}>Helmet cam</Text>
              <Text style={styles.signalSubtitle}>Pupil dilation: normal</Text>
            </View>
          </View>

          {/* Signal 3: Smartwatch */}
          <View style={styles.signalRow}>
            <View style={[styles.signalIconCircle, { backgroundColor: "rgba(234, 88, 12, 0.15)" }]}>
              <MaterialCommunityIcons name="watch" size={18} color={orangeDark} />
            </View>
            <View style={styles.signalTextContainer}>
              <Text style={styles.signalTitle}>Smartwatch</Text>
              <Text style={styles.signalSubtitle}>HRV trending down</Text>
            </View>
          </View>

          {/* Signal 4: Heart Rate */}
          <View style={[styles.signalRow, { marginBottom: 0 }]}>
            <View style={[styles.signalIconCircle, { backgroundColor: "rgba(182, 204, 0, 0.2)" }]}>
              <Feather name="heart" size={18} color="#9cae00" />
            </View>
            <View style={styles.signalTextContainer}>
              <Text style={styles.signalTitle}>Heart rate</Text>
              <Text style={styles.signalSubtitle}>72 bpm · resting zone</Text>
            </View>
            <Text style={styles.signalValue}>72</Text>
          </View>
        </View>
        {/* Today's Timeline Card */}
        <View style={styles.timelineCard}>
          <Text style={styles.cardHeaderSmall}>TODAY'S TIMELINE</Text>
          <View style={styles.timelineList}>
            {timelineEvents.map((evt, idx) => {
              const dotColor = evt.color === "green" ? kickerGreen : evt.color === "orange" ? orangeDark : red;
              return (
                <View key={idx} style={styles.timelineEventRow}>
                  <Text style={styles.timelineTime}>{evt.time}</Text>
                  <View style={[styles.timelineDot, { backgroundColor: dotColor }]} />
                  <Text style={styles.timelineLabel}>{evt.label}</Text>
                </View>
              );
            })}
          </View>
        </View>

        {/* Suggested Break Spots */}
        {suggestedSpots.length > 0 && (
          <View style={styles.spotsCard}>
            <Text style={styles.cardHeaderSmall}>SUGGESTED BREAK SPOTS</Text>
            
            {suggestedSpots.slice(0, 2).map((spot, idx) => {
              const iconName = spot.type === "gas_station" ? "droplet" : "coffee";
              const timeEst = Math.round(spot.distanceKm * 2.2); // Rough driving time
              return (
                <View key={idx} style={styles.spotRow}>
                  <View style={styles.spotIconCircle}>
                    <Feather name={iconName} size={18} color="#9cae00" />
                  </View>
                  <View style={styles.spotTextContainer}>
                    <Text style={styles.spotTitle}>{spot.name} · {spot.distanceKm} km</Text>
                    <Text style={styles.spotSubtitle}>4.6 ★ · open</Text>
                  </View>
                  <Text style={styles.spotTimeText}>{timeEst} MIN</Text>
                </View>
              );
            })}
          </View>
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
    backgroundColor: "#fff6f0",
    borderRadius: 24,
    padding: 24,
    marginBottom: 24,
    borderWidth: 1,
    borderColor: "rgba(249, 115, 22, 0.3)",
  },
  alertHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 16,
  },
  moonIconCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(249, 115, 22, 0.15)",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },
  alertTitle: {
    fontFamily: "Oswald_700Bold",
    fontSize: 20,
    color: orange,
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
  alertDescBold: {
    fontFamily: "Inter_600SemiBold",
    color: ink,
  },
  alertButton: {
    backgroundColor: orange,
    borderRadius: 30,
    paddingVertical: 16,
    alignItems: "center",
  },
  alertButtonText: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 15,
    color: paper,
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
  signalsCard: {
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
    marginBottom: 20,
  },
  signalRow: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: cardBg,
    padding: 16,
    borderRadius: 16,
    marginBottom: 12,
  },
  signalIconCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "rgba(182, 204, 0, 0.2)",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 16,
  },
  signalTextContainer: {
    flex: 1,
  },
  signalTitle: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 14,
    color: ink,
    marginBottom: 4,
  },
  signalSubtitle: {
    fontFamily: "Inter_400Regular",
    fontSize: 13,
    color: muted,
  },
  timelineCard: {
    backgroundColor: paper,
    borderRadius: 24,
    padding: 24,
    marginTop: 16,
    marginBottom: 24,
    marginHorizontal: 0,
    borderWidth: 1,
    borderColor: "rgba(0,0,0,0.04)"
  },
  timelineList: {
    marginTop: 16,
    gap: 16
  },
  timelineEventRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  timelineTime: {
    fontFamily: "SpaceMono_400Regular",
    fontSize: 12,
    color: ink,
    opacity: 0.6,
    width: 45
  },
  timelineDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginHorizontal: 12
  },
  timelineLabel: {
    fontFamily: "Inter_500Medium",
    fontSize: 14,
    color: ink
  },
  spotsCard: {
    backgroundColor: paper,
    borderRadius: 24,
    padding: 24,
    marginBottom: 24,
    borderWidth: 1,
    borderColor: "rgba(17, 25, 35, 0.08)",
  },
  spotRow: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: cardBg,
    padding: 16,
    borderRadius: 16,
    marginBottom: 12,
  },
  spotIconCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(182, 204, 0, 0.2)",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 16,
  },
  spotTextContainer: {
    flex: 1,
  },
  spotTitle: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 14,
    color: ink,
    marginBottom: 4,
  },
  spotSubtitle: {
    fontFamily: "Inter_400Regular",
    fontSize: 13,
    color: muted,
  },
  spotTimeText: {
    fontFamily: "RobotoMono_500Medium",
    fontSize: 11,
    color: kickerGreen,
    letterSpacing: 1,
  },
});
