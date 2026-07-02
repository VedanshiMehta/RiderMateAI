import { Feather, MaterialCommunityIcons } from "@expo/vector-icons";
import distance from "@turf/distance";
import { point } from "@turf/helpers";
import Constants from "expo-constants";
import { LinearGradient } from "expo-linear-gradient";
import * as Linking from "expo-linking";
import { useRouter } from "expo-router";
import React from "react";
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import MapView, { Marker, Polyline, PROVIDER_DEFAULT } from "react-native-maps";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAuth } from "../../context/AuthContext";
import { useGroupRide } from "../../context/GroupRideContext";
import { useLocation } from "../../context/LocationContext";
import { useRoute } from "../../context/RouteContext";
import { useMapManager } from "../../hooks/useMapManager";
import {
  fetchGoogleRoute,
  fetchOSRMRoute,
} from "../../services/routingService";

const accent = "#c7df00";
const ink = "#111923";
const muted = "#65707d";
const paper = "#ffffff";
const bgLight = "#f8f9f0";

const mockRiders = [
  {
    id: "y",
    initial: "Y",
    name: "You · me",
    role: "LEAD",
    gap: "—",
    color: "#c7df00",
    textColor: "#fff",
    coordinate: { latitude: 19.076, longitude: 72.8777 },
  },
  {
    id: "a",
    initial: "A",
    name: "Aman",
    role: "",
    gap: "0.4 km",
    color: "#ef5350",
    textColor: "#fff",
    coordinate: { latitude: 19.074, longitude: 72.875 },
  },
  {
    id: "p",
    initial: "P",
    name: "Priya",
    role: "",
    gap: "1.1 km",
    color: "#00b060",
    textColor: "#fff",
    coordinate: { latitude: 19.071, longitude: 72.871 },
  },
  {
    id: "v",
    initial: "V",
    name: "Vikram",
    role: "",
    gap: "1.8 km",
    color: "#f57c00",
    textColor: "#fff",
    coordinate: { latitude: 19.068, longitude: 72.868 },
  },
  {
    id: "r",
    initial: "R",
    name: "Rahul",
    role: "SWEEP",
    gap: "2.3 km",
    color: "#e53935",
    textColor: "#fff",
    coordinate: { latitude: 19.065, longitude: 72.865 },
  },
];

export default function GroupScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { user } = useAuth();
  const {
    activeTripId,
    riders: liveRiders,
    createTrip,
    joinTrip,
  } = useGroupRide();
  const { route, routeCoords } = useRoute();
  const { location } = useLocation();
  const [manualCode, setManualCode] = React.useState("");
  const [packRouteCoords, setPackRouteCoords] = React.useState<
    { latitude: number; longitude: number }[]
  >([]);
  const mapRef = React.useRef<MapView>(null);

  const startLat =
    typeof location?.coords?.latitude === "number"
      ? location.coords.latitude
      : 19.076;
  const startLng =
    typeof location?.coords?.longitude === "number"
      ? location.coords.longitude
      : 72.8777;

  useMapManager(
    route.destination,
    route.latitude,
    route.longitude,
    startLat,
    startLng,
    () => {},
  );

  // Sort riders so the current user is always at the top and add distances
  const currentUserData = liveRiders.find((r) => r.uid === user?.uid);

  const displayRiders = [...liveRiders]
    .map((rider) => {
      let distanceKm = 0;
      if (currentUserData && rider.uid !== user?.uid) {
        const from = point([
          currentUserData.longitude,
          currentUserData.latitude,
        ]);
        const to = point([rider.longitude, rider.latitude]);
        distanceKm = distance(from, to, { units: "kilometers" });
      }
      return { ...rider, distanceKm };
    })
    .sort((a, b) => {
      if (a.uid === user?.uid) return -1;
      if (b.uid === user?.uid) return 1;
      return 0;
    });

  let maxGap = 0;
  let furthestRider: any = null;
  displayRiders.forEach((r) => {
    if (r.uid !== user?.uid && r.distanceKm > maxGap) {
      maxGap = r.distanceKm;
      furthestRider = r;
    }
  });

  // Fetch the pack route from furthest rider to current user
  React.useEffect(() => {
    if (!furthestRider || !currentUserData) {
      setPackRouteCoords([]);
      return;
    }

    const googleMapsApiKey =
      Platform.OS === "ios"
        ? Constants.expoConfig?.ios?.config?.googleMapsApiKey
        : Constants.expoConfig?.android?.config?.googleMaps?.apiKey;

    let active = true;

    async function fetchPackRoute() {
      let coords = null;
      if (googleMapsApiKey) {
        coords = await fetchGoogleRoute(
          furthestRider!.latitude,
          furthestRider!.longitude,
          currentUserData!.latitude,
          currentUserData!.longitude,
          googleMapsApiKey,
        );
      }
      if (!coords || coords.length === 0) {
        coords = await fetchOSRMRoute(
          furthestRider!.latitude,
          furthestRider!.longitude,
          currentUserData!.latitude,
          currentUserData!.longitude,
        );
      }

      if (active && coords && coords.length > 0) {
        setPackRouteCoords(coords);
      } else if (active) {
        setPackRouteCoords([]);
      }
    }

    fetchPackRoute();

    return () => {
      active = false;
    };
  }, [
    furthestRider?.latitude,
    furthestRider?.longitude,
    currentUserData?.latitude,
    currentUserData?.longitude,
  ]);

  const handleJoinCode = () => {
    if (manualCode.length === 6) {
      joinTrip(manualCode);
      setManualCode("");
    }
  };

  // Handle sharing invite
  const handleInvite = async () => {
    try {
      let tripId = activeTripId;
      if (!tripId) {
        tripId = await createTrip();
      }

      const link = Linking.createURL(`join/${tripId}`);
      await Share.share({
        message: `Join my pack on RiderMate! Tap here: ${link}`,
      });
    } catch (error) {
      console.error("Error sharing invite:", error);
    }
  };

  // Fit map to show all riders whenever their locations change
  React.useEffect(() => {
    if (displayRiders.length > 0 && mapRef.current) {
      const coordinates = displayRiders.map((r) => ({
        latitude: r.latitude,
        longitude: r.longitude,
      }));
      if (startLat && startLng) {
        coordinates.push({ latitude: startLat, longitude: startLng });
      }
      // Add a slight delay to ensure the map layout is ready
      setTimeout(() => {
        if (mapRef.current) {
          mapRef.current.fitToCoordinates(coordinates, {
            edgePadding: { top: 40, right: 40, bottom: 40, left: 40 },
            animated: true,
          });
        }
      }, 500);
    }
  }, [displayRiders, route.latitude, route.longitude]);

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={"padding"}
      keyboardVerticalOffset={0}
    >
      <LinearGradient
        colors={["#eff3d8", "#fafafa", "#fafafa"]}
        locations={[0, 0.4, 1]}
        style={[styles.container, { paddingTop: insets.top }]}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {/* Header Section */}
          <View style={styles.headerRow}>
            <Text style={styles.kicker}>COMMUNITY · GROUP</Text>
            <Text style={styles.title}>RIDE AS ONE PACK.</Text>
            <Text style={styles.subtitle}>
              Live positions, gaps, and walkie-talkie voice across your Bullet
              group.
            </Text>
          </View>

          {/* Live Interactive Map Card */}
          <View style={styles.mapCard}>
            <MapView
              ref={mapRef}
              provider={PROVIDER_DEFAULT}
              style={{ width: "100%", height: 220 }}
              customMapStyle={mapStyle}
              initialRegion={{
                latitude: 19.071,
                longitude: 72.871,
                latitudeDelta: 0.04,
                longitudeDelta: 0.04,
              }}
              scrollEnabled={false}
              zoomEnabled={false}
            >
              {/* Route connecting the entire pack (furthest rider to current user) */}
              {packRouteCoords.length > 0 && (
                <Polyline
                  coordinates={packRouteCoords}
                  strokeColor={accent}
                  strokeWidth={5}
                  lineCap="round"
                  lineJoin="round"
                  zIndex={9}
                />
              )}

              {/* Route connecting current user to the destination */}
              {route.latitude && route.longitude && (
                <Polyline
                  coordinates={
                    routeCoords.length > 0
                      ? routeCoords
                      : [
                          { latitude: startLat, longitude: startLng },
                          {
                            latitude: route.latitude,
                            longitude: route.longitude,
                          },
                        ]
                  }
                  strokeColor={accent}
                  strokeWidth={5}
                  lineCap="round"
                  lineJoin="round"
                  zIndex={10}
                />
              )}

              {displayRiders.map((rider) => (
                <Marker
                  key={rider.uid}
                  coordinate={{
                    latitude: rider.latitude,
                    longitude: rider.longitude,
                  }}
                >
                  <View
                    style={{
                      width: 24,
                      height: 24,
                      borderRadius: 12,
                      backgroundColor: rider.color,
                      borderWidth: 2,
                      borderColor: "#fff",
                      alignItems: "center",
                      justifyContent: "center",
                      shadowColor: "#000",
                      shadowOpacity: 0.2,
                      shadowRadius: 4,
                      shadowOffset: { width: 0, height: 2 },
                      elevation: 4,
                    }}
                  >
                    <Text
                      style={{
                        fontFamily: "Inter_600SemiBold",
                        fontSize: 10,
                        color: "#fff",
                      }}
                    >
                      {rider.initial}
                    </Text>
                  </View>
                </Marker>
              ))}
            </MapView>

            {/* Badge Overlay */}
            <View
              style={{
                position: "absolute",
                top: 16,
                left: 16,
                backgroundColor: "rgba(255,255,255,0.9)",
                paddingHorizontal: 12,
                paddingVertical: 6,
                borderRadius: 12,
              }}
            >
              <Text
                style={{
                  fontFamily: "RobotoMono_500Medium",
                  fontSize: 8,
                  letterSpacing: 1,
                  color: "#111923",
                }}
              >
                BULLET BOYS · {displayRiders.length} RIDERS
              </Text>
            </View>
          </View>

          {/* Distance Alert Banner (Only show if multiple riders) */}
          {displayRiders.length > 1 && (
            <View style={styles.alertBanner}>
              <View style={styles.alertIconCircle}>
                <MaterialCommunityIcons
                  name="access-point"
                  size={16}
                  color="#e65100"
                />
              </View>
              <Text style={styles.alertText}>
                {furthestRider ? (
                  <>
                    <Text style={{ fontFamily: "Inter_600SemiBold" }}>
                      {(furthestRider as any).name}
                    </Text>{" "}
                    is {maxGap.toFixed(1)} km behind
                  </>
                ) : (
                  <>
                    <Text style={{ fontFamily: "Inter_600SemiBold" }}>
                      Tracking
                    </Text>{" "}
                    {displayRiders.length - 1} other riders
                  </>
                )}
              </Text>
            </View>
          )}

          {/* Pack List Container */}
          <View style={styles.packContainer}>
            <Text style={styles.packTitle}>PACK</Text>

            {displayRiders.length === 0 ? (
              <View style={{ paddingVertical: 20, alignItems: "center" }}>
                <Feather
                  name="user-plus"
                  size={32}
                  color={muted}
                  style={{ marginBottom: 12, opacity: 0.5 }}
                />
                <Text
                  style={{
                    fontFamily: "Inter_500Medium",
                    color: muted,
                    textAlign: "center",
                  }}
                >
                  No one here yet.{"\n"}Tap Start & Invite below to create your
                  pack!
                </Text>
              </View>
            ) : (
              <View style={styles.packList}>
                {displayRiders.map((rider, index) => (
                  <View key={rider.uid} style={styles.riderRow}>
                    <View style={styles.riderRowLeft}>
                      <View
                        style={[
                          styles.riderAvatar,
                          { backgroundColor: rider.color },
                        ]}
                      >
                        <Text style={styles.riderAvatarText}>
                          {rider.initial}
                        </Text>
                      </View>
                      <View>
                        <Text style={styles.riderName}>{rider.name}</Text>
                        {rider.role ? (
                          <Text style={styles.riderRole}>{rider.role}</Text>
                        ) : null}
                      </View>
                    </View>
                    <Text style={styles.riderGap}>
                      {rider.uid === user?.uid
                        ? "—"
                        : `${rider.distanceKm.toFixed(1)} km`}
                    </Text>
                  </View>
                ))}
              </View>
            )}
          </View>

          {/* Stats Row */}
          <View style={styles.statsRow}>
            <View style={styles.statCard}>
              <Text style={styles.statValue}>{displayRiders.length}</Text>
              <Text style={styles.statLabel}>RIDERS</Text>
            </View>
            <View style={styles.statCard}>
              <Text
                style={[
                  styles.statValue,
                  { color: displayRiders.length > 1 ? "#f57c00" : muted },
                ]}
              >
                {displayRiders.length > 1 ? maxGap.toFixed(1) : "0"}
              </Text>
              <Text style={styles.statLabel}>GAP KM</Text>
            </View>
            <View style={styles.statCard}>
              <Text
                style={[
                  styles.statValue,
                  { color: displayRiders.length > 0 ? "#c7df00" : muted },
                ]}
              >
                {displayRiders.length > 0 ? "64" : "0"}
              </Text>
              <Text style={styles.statLabel}>AVG KM/H</Text>
            </View>
          </View>

          {/* Actions Row */}
          <View style={styles.actionsRow}>
            <Pressable style={styles.inviteBtn} onPress={handleInvite}>
              <Feather
                name="users"
                size={16}
                color={ink}
                style={{ marginRight: 8 }}
              />
              <Text style={styles.inviteBtnText}>
                {activeTripId ? "Invite More" : "Start & Invite"}
              </Text>
            </Pressable>
            <Pressable
              style={styles.pttBtn}
              onPress={() => router.push("/(voice)/voice")}
            >
              <Feather
                name="mic"
                size={16}
                color={ink}
                style={{ marginRight: 8 }}
              />
              <Text style={styles.pttBtnText}>Push to talk</Text>
            </Pressable>
          </View>

          {/* Manual Join / Code Display (Great for simulator testing) */}
          <View style={styles.codeRow}>
            {activeTripId && (
              <View
                style={{
                  alignItems: "center",
                  marginBottom: 24,
                  paddingBottom: 24,
                  borderBottomWidth: 1,
                  borderBottomColor: "rgba(0,0,0,0.05)",
                  width: "100%",
                }}
              >
                <Text
                  style={{
                    fontFamily: "Inter_400Regular",
                    color: muted,
                    fontSize: 12,
                    marginBottom: 4,
                  }}
                >
                  YOUR TRIP CODE
                </Text>
                <Text
                  style={{
                    fontFamily: "RobotoMono_500Medium",
                    color: ink,
                    fontSize: 24,
                    letterSpacing: 4,
                  }}
                >
                  {activeTripId}
                </Text>
              </View>
            )}

            <View style={{ alignItems: "center", width: "100%" }}>
              <Text
                style={{
                  fontFamily: "Inter_400Regular",
                  color: muted,
                  fontSize: 14,
                  marginBottom: 12,
                }}
              >
                {activeTripId
                  ? "Switch to a different pack:"
                  : "Or join an existing pack:"}
              </Text>
              <View style={{ flexDirection: "row", gap: 12, width: "100%" }}>
                <TextInput
                  style={styles.codeInput}
                  placeholder="Enter Code..."
                  placeholderTextColor={muted}
                  autoCapitalize="characters"
                  maxLength={6}
                  value={manualCode}
                  onChangeText={setManualCode}
                  multiline={false}
                  numberOfLines={1}
                />
                <Pressable
                  style={[
                    styles.joinCodeBtn,
                    manualCode.length < 6 && { opacity: 0.5 },
                  ]}
                  onPress={handleJoinCode}
                  disabled={manualCode.length < 6}
                >
                  <Text style={styles.joinCodeBtnText}>Join</Text>
                </Pressable>
              </View>
            </View>
          </View>
        </ScrollView>
      </LinearGradient>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    padding: 24,
    paddingBottom: 220, // space for tab bar and bottom inputs
  },
  headerRow: {
    marginTop: 40,
    marginBottom: 24,
  },
  kicker: {
    fontFamily: "RobotoMono_500Medium",
    fontSize: 10,
    color: "#a4b52b",
    letterSpacing: 2,
    marginBottom: 8,
  },
  title: {
    fontFamily: "Oswald_700Bold",
    fontSize: 32,
    color: ink,
    textTransform: "uppercase",
    marginBottom: 12,
  },
  subtitle: {
    fontFamily: "Inter_400Regular",
    fontSize: 14,
    color: muted,
    lineHeight: 20,
  },
  mapCard: {
    backgroundColor: "#f5f5f0",
    borderRadius: 24,
    borderWidth: 1,
    borderColor: "rgba(17, 25, 35, 0.06)",
    overflow: "hidden",
    marginBottom: 16,
  },
  alertBanner: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#ffe6d6",
    borderColor: "#ffccaa",
    borderWidth: 1,
    borderRadius: 20,
    padding: 16,
    marginBottom: 24,
  },
  alertIconCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: "rgba(230, 81, 0, 0.15)",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },
  alertText: {
    fontFamily: "Inter_400Regular",
    fontSize: 14,
    color: ink,
  },
  packContainer: {
    backgroundColor: paper,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: "rgba(17, 25, 35, 0.08)",
    padding: 24,
    marginBottom: 24,
  },
  packTitle: {
    fontFamily: "RobotoMono_500Medium",
    fontSize: 10,
    color: muted,
    letterSpacing: 2,
    marginBottom: 16,
  },
  packList: {
    gap: 12,
  },
  riderRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "#f5f5f0",
    borderRadius: 20,
    padding: 12,
  },
  riderRowLeft: {
    flexDirection: "row",
    alignItems: "center",
  },
  riderAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },
  riderAvatarText: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 16,
    color: paper,
  },
  riderName: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 14,
    color: ink,
  },
  riderRole: {
    fontFamily: "RobotoMono_500Medium",
    fontSize: 8,
    color: muted,
    letterSpacing: 1,
    marginTop: 2,
  },
  riderGap: {
    fontFamily: "RobotoMono_500Medium",
    fontSize: 12,
    color: muted,
  },
  statsRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 12,
    marginBottom: 24,
  },
  statCard: {
    flex: 1,
    backgroundColor: "#f5f5f0",
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: "rgba(17, 25, 35, 0.04)",
  },
  statValue: {
    fontFamily: "Oswald_700Bold",
    fontSize: 24,
    color: ink,
    marginBottom: 4,
  },
  statLabel: {
    fontFamily: "RobotoMono_500Medium",
    fontSize: 8,
    color: muted,
    letterSpacing: 1.5,
  },
  actionsRow: {
    flexDirection: "row",
    gap: 12,
  },
  inviteBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: paper,
    borderRadius: 24,
    height: 64,
    borderWidth: 1,
    borderColor: "rgba(17, 25, 35, 0.08)",
  },
  inviteBtnText: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 14,
    color: ink,
  },
  pttBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: accent,
    borderRadius: 24,
    height: 64,
    shadowColor: accent,
    shadowOpacity: 0.3,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 6,
  },
  pttBtnText: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 14,
    color: ink,
  },
  codeRow: {
    marginTop: 24,
    padding: 20,
    backgroundColor: paper,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "rgba(17, 25, 35, 0.08)",
    alignItems: "center",
  },
  codeInput: {
    flex: 1,
    height: 56,
    minHeight: 56,
    paddingVertical: 0,
    backgroundColor: bgLight,
    borderRadius: 12,
    paddingHorizontal: 16,
    fontFamily: "RobotoMono_500Medium",
    fontSize: 16,
    color: ink,
    letterSpacing: 2,
  },
  joinCodeBtn: {
    height: 56,
    paddingHorizontal: 24,
    backgroundColor: ink,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  joinCodeBtnText: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 14,
    color: paper,
  },
});

const mapStyle = [
  {
    elementType: "geometry",
    stylers: [{ color: "#f5f5f5" }],
  },
  {
    elementType: "labels.icon",
    stylers: [{ visibility: "off" }],
  },
  {
    elementType: "labels.text.fill",
    stylers: [{ color: "#616161" }],
  },
  {
    elementType: "labels.text.stroke",
    stylers: [{ color: "#f5f5f5" }],
  },
  {
    featureType: "administrative.land_parcel",
    elementType: "labels.text.fill",
    stylers: [{ color: "#bdbdbd" }],
  },
  {
    featureType: "poi",
    elementType: "geometry",
    stylers: [{ color: "#eeeeee" }],
  },
  {
    featureType: "poi",
    elementType: "labels.text.fill",
    stylers: [{ color: "#757575" }],
  },
  {
    featureType: "road",
    elementType: "geometry",
    stylers: [{ color: "#ffffff" }],
  },
  {
    featureType: "road.arterial",
    elementType: "labels.text.fill",
    stylers: [{ color: "#757575" }],
  },
  {
    featureType: "road.highway",
    elementType: "geometry",
    stylers: [{ color: "#dadada" }],
  },
  {
    featureType: "road.highway",
    elementType: "labels.text.fill",
    stylers: [{ color: "#616161" }],
  },
  {
    featureType: "road.local",
    elementType: "labels.text.fill",
    stylers: [{ color: "#9e9e9e" }],
  },
  {
    featureType: "transit.line",
    elementType: "geometry",
    stylers: [{ color: "#e5e5e5" }],
  },
  {
    featureType: "transit.station",
    elementType: "geometry",
    stylers: [{ color: "#eeeeee" }],
  },
  {
    featureType: "water",
    elementType: "geometry",
    stylers: [{ color: "#c9c9c9" }],
  },
  {
    featureType: "water",
    elementType: "labels.text.fill",
    stylers: [{ color: "#9e9e9e" }],
  },
];
