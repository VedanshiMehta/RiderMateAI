import { Ionicons, MaterialCommunityIcons, Feather } from "@expo/vector-icons";
import BottomSheet, { BottomSheetScrollView } from "@gorhom/bottom-sheet";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Dimensions,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  Animated,
  Easing,
  Platform,
  ActivityIndicator,
  KeyboardAvoidingView,
} from "react-native";
import { useUser } from "../../context/UserContext";
import MapView, { Circle, Marker, Polyline, PROVIDER_DEFAULT } from "react-native-maps";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import * as Location from "expo-location";
import Constants from "expo-constants";
import { useRoute } from "../../context/RouteContext";
import { useLocation } from "../../context/LocationContext";
import { useGroupRide } from "../../context/GroupRideContext";
import { useAuth } from "../../context/AuthContext";
import { useMapManager } from "../../hooks/useMapManager";
import { useUserLocation } from "../../hooks/useUserLocation";
import { useRouteHazards } from "../../hooks/useRouteHazards";
import { hazardTypeInfo } from "../../services/hazardService";
import { ICONS } from "../../constants/icons";

const { width, height } = Dimensions.get("window");

const accent = "#c7df00";
const ink = "#111923";
const muted = "#6b7280";
const paper = "#ffffff";
const bg = "#f4f5f0";
const riderPulse = "#7f9200";
const iosGoogleMapsConfig = Constants.expoConfig?.ios?.config as
  | { googleMaps?: { apiKey?: string } }
  | undefined;
const androidGoogleMapsConfig = Constants.expoConfig?.android?.config as
  | { googleMaps?: { apiKey?: string } }
  | undefined;
const googleMapsApiKey =
  iosGoogleMapsConfig?.googleMaps?.apiKey ||
  androidGoogleMapsConfig?.googleMaps?.apiKey ||
  "";


const presets = [
  { name: "Lonavala", lat: 18.73, lng: 73.40 },
  { name: "Pune", lat: 18.52, lng: 73.85 },
  { name: "Khopoli", lat: 18.79, lng: 73.35 },
  { name: "Lavasa", lat: 18.41, lng: 73.50 },
  { name: "Mahabaleshwar", lat: 17.92, lng: 73.66 },
  { name: "Alibaug", lat: 18.65, lng: 72.88 },
];


const LOCAL_GEOCODE_DB: Record<string, { latitude: number; longitude: number }> = {
  "las vegas": { latitude: 36.1699, longitude: -115.1398 },
  "las vegas nv": { latitude: 36.1699, longitude: -115.1398 },
  "dakor": { latitude: 22.7533, longitude: 73.1549 },
  "dakor gujarat": { latitude: 22.7533, longitude: 73.1549 },
  "valsad": { latitude: 20.5997, longitude: 72.9342 },
  "valsad gujarat": { latitude: 20.5997, longitude: 72.9342 },
  "san francisco": { latitude: 37.7749, longitude: -122.4194 },
  "san francisco ca": { latitude: 37.7749, longitude: -122.4194 },
};
const normalizeCityName = (str: string) => {
  return str.toLowerCase().replace(/[^a-z0-9]/g, " ").replace(/\s+/g, " ").trim();
};

const decodePolyline = (encoded: string) => {
  let index = 0;
  let lat = 0;
  let lng = 0;
  const coordinates: { latitude: number; longitude: number }[] = [];

  while (index < encoded.length) {
    let shift = 0;
    let result = 0;
    let byte = 0;

    do {
      byte = encoded.charCodeAt(index++) - 63;
      result |= (byte & 0x1f) << shift;
      shift += 5;
    } while (byte >= 0x20);

    lat += result & 1 ? ~(result >> 1) : result >> 1;
    shift = 0;
    result = 0;

    do {
      byte = encoded.charCodeAt(index++) - 63;
      result |= (byte & 0x1f) << shift;
      shift += 5;
    } while (byte >= 0x20);

    lng += result & 1 ? ~(result >> 1) : result >> 1;
    coordinates.push({ latitude: lat / 1e5, longitude: lng / 1e5 });
  }

  return coordinates;
};

export default function MapScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const bottomSheetRef = useRef<BottomSheet>(null);
  const mapRef = useRef<MapView>(null);
  const snapPoints = useMemo(() => ["35%", "50%", "90%"], []);
  
  const { route, setRoute, clearRoute } = useRoute();
  const { riders } = useGroupRide();
  const { user } = useAuth();
  const { location, currentCity } = useLocation();
  const { profile } = useUser();
  
  const [searchText, setSearchText] = useState("");
  const [androidPulse, setAndroidPulse] = useState({ first: 0, second: 0 });

  const [userPulseAnim] = useState(() => new Animated.Value(0));
  const [userPulseAnimSecond] = useState(() => new Animated.Value(0));
  const [userDotAnim] = useState(() => new Animated.Value(1));

  useEffect(() => {
    const useNative = Platform.OS === "ios";
    const createPulse = (value: Animated.Value, delay: number) =>
      Animated.loop(
        Animated.sequence([
          Animated.delay(delay),
          Animated.timing(value, {
            toValue: 1,
            duration: 1800,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: useNative,
          }),
          Animated.timing(value, {
            toValue: 0,
            duration: 0,
            useNativeDriver: useNative,
          }),
        ])
      );

    const animation = Animated.parallel([
      createPulse(userPulseAnim, 0),
      createPulse(userPulseAnimSecond, 900),
      Animated.loop(
        Animated.sequence([
          Animated.timing(userDotAnim, {
            toValue: 1.12,
            duration: 900,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: useNative,
          }),
          Animated.timing(userDotAnim, {
            toValue: 1,
            duration: 900,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: useNative,
          }),
        ])
      ),
    ]);

    animation.start();

    return () => {
      animation.stop();
    };
  }, [userDotAnim, userPulseAnim, userPulseAnimSecond]);

  useEffect(() => {
    if (Platform.OS !== "android") return;

    const startTime = Date.now();
    const intervalId = setInterval(() => {
      const elapsed = Date.now() - startTime;
      const cycle = 1800;
      setAndroidPulse({
        first: (elapsed % cycle) / cycle,
        second: ((elapsed + cycle / 2) % cycle) / cycle,
      });
    }, 50);

    return () => {
      clearInterval(intervalId);
    };
  }, []);

  const userPulseScale = userPulseAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.7, 2.8],
  });
  const userPulseOpacity = userPulseAnim.interpolate({
    inputRange: [0, 0.35, 1],
    outputRange: [0.55, 0.28, 0],
  });
  const userPulseScaleSecond = userPulseAnimSecond.interpolate({
    inputRange: [0, 1],
    outputRange: [0.7, 2.8],
  });
  const userPulseOpacitySecond = userPulseAnimSecond.interpolate({
    inputRange: [0, 0.35, 1],
    outputRange: [0.45, 0.22, 0],
  });

  const userInitial = profile?.avatarInitials || (profile?.userName ? profile.userName.charAt(0).toUpperCase() : "R");
  
  // Custom scroll indicator states
  const [scrollX, setScrollX] = useState(0);
  const [contentWidth, setContentWidth] = useState(1);
  const [scrollViewWidth, setScrollViewWidth] = useState(1);

  const startLat = typeof location?.coords?.latitude === "number" ? location.coords.latitude : 37.78825;
  const startLng = typeof location?.coords?.longitude === "number" ? location.coords.longitude : -122.4324;
  const { hazards, loading } = useRouteHazards(startLat, startLng);
  
  // Sync search input when route destination is loaded from storage
  useEffect(() => {
    if (route.destination) {
      setSearchText(route.destination);
    } else {
      setSearchText("");
    }
  }, [route.destination]);
  
  const androidPulseRadiusFirst = 8 + androidPulse.first * 62;
  const androidPulseRadiusSecond = 8 + androidPulse.second * 62;
  const androidPulseOpacityFirst = Math.max(0, 0.42 * (1 - androidPulse.first));
  const androidPulseOpacitySecond = Math.max(0, 0.32 * (1 - androidPulse.second));

  const { routeCoords, handleSearchSubmit } = useMapManager(
    route.destination,
    route.latitude,
    route.longitude,
    startLat,
    startLng,
    (name, lat, lng) => {
      setRoute(name, lat, lng);
      setSearchText(name);
      router.push("/(weather)/weather" as any);
    }
  );

  const handleZoomIn = async () => {
    if (mapRef.current) {
      try {
        const camera = await mapRef.current.getCamera();
        if (camera.zoom !== undefined) {
          camera.zoom += 1;
        } else {
          camera.altitude = camera.altitude ? camera.altitude / 2 : 1000;
        }
        mapRef.current.animateCamera(camera, { duration: 300 });
      } catch (e) {
        console.error("Zoom In failed", e);
      }
    }
  };

  const handleZoomOut = async () => {
    if (mapRef.current) {
      try {
        const camera = await mapRef.current.getCamera();
        if (camera.zoom !== undefined) {
          camera.zoom -= 1;
        } else {
          camera.altitude = camera.altitude ? camera.altitude * 2 : 5000;
        }
        mapRef.current.animateCamera(camera, { duration: 300 });
      } catch (e) {
        console.error("Zoom Out failed", e);
      }
    }
  };

  const handleCenterOnRider = async () => {
    if (!mapRef.current) return;

    try {
      const camera = await mapRef.current.getCamera();
      mapRef.current.animateCamera(
        {
          ...camera,
          center: {
            latitude: startLat,
            longitude: startLng,
          },
          zoom: Platform.OS === "android" ? 17 : camera.zoom ?? 17,
          altitude: Platform.OS === "ios" ? 850 : camera.altitude,
          pitch: 0,
          heading: 0,
        },
        { duration: 650 }
      );
    } catch (e) {
      console.error("Center on rider failed", e);
    }
  };

  const handleSelectPreset = (name: string, lat: number, lng: number) => {
    setRoute(name, lat, lng);
    setSearchText(name);
    router.push("/(weather)/weather" as any);
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={Platform.OS === "ios" ? 0 : 24}
    >
    <View style={styles.container}>
      <MapView
        ref={mapRef}
        provider={PROVIDER_DEFAULT}
        style={{ ...StyleSheet.absoluteFill as any }}
        region={{
          latitude: route.latitude && route.longitude 
            ? (startLat + route.latitude) / 2 
            : startLat,
          longitude: route.latitude && route.longitude 
            ? (startLng + route.longitude) / 2 
            : startLng,
          latitudeDelta: route.latitude && route.longitude 
            ? Math.abs(startLat - route.latitude) * 1.5 + 0.05 
            : 0.04,
          longitudeDelta: route.latitude && route.longitude 
            ? Math.abs(startLng - route.longitude) * 1.5 + 0.05 
            : 0.04,
        }}
        showsUserLocation={false}
        showsMyLocationButton={false}
        showsCompass={false}
        showsTraffic={true}
        customMapStyle={mapStyle}
      >
        {/* Render hazard markers */}
        {hazards.map((hazard) => {
          const info = hazardTypeInfo[hazard.type] || hazardTypeInfo["Pothole"];
          return (
            <Marker
              key={hazard.id}
              coordinate={{ latitude: hazard.latitude, longitude: hazard.longitude }}
            >
              <View
                style={[
                  styles.markerContainer,
                  { borderColor: paper, backgroundColor: info.color },
                ]}
              >
                {info.iconType === "feather" && (
                  <Feather name={info.icon as any} size={16} color={paper} />
                )}
                {info.iconType === "ionicons" && (
                  <Ionicons name={info.icon as any} size={16} color={paper} />
                )}
                {info.iconType === "materialcommunity" && (
                  <MaterialCommunityIcons name={info.icon as any} size={16} color={paper} />
                )}
                {info.iconType === "custom" && info.icon === "barricade" && (
                  <ICONS.Barricade size={16} color={paper} />
                )}
                {info.iconType === "custom" && info.icon === "water-logging" && (
                  <ICONS.WaterLogging size={16} color={paper} />
                )}
              </View>
            </Marker>
          );
        })}

        {/* Route rendering (Polyline & Destination marker) */}
        {route.destination && route.latitude && route.longitude && (
          <>
            <Marker
              coordinate={{ latitude: route.latitude, longitude: route.longitude }}
              title={route.destination}
              description="Destination"
            >
              <View style={styles.destinationMarker}>
                <Feather name="flag" size={16} color={paper} />
              </View>
            </Marker>

            <Polyline
              coordinates={routeCoords.length > 0 ? routeCoords : [
                { latitude: startLat, longitude: startLng },
                { latitude: route.latitude, longitude: route.longitude },
              ]}
              strokeColor={accent}
              strokeWidth={5}
              lineCap="round"
              lineJoin="round"
            />
          </>
        )}

        {Platform.OS === "android" && (
          <>
            <Circle
              center={{ latitude: startLat, longitude: startLng }}
              radius={androidPulseRadiusFirst}
              strokeWidth={2}
              strokeColor={`rgba(127, 146, 0, ${androidPulseOpacityFirst})`}
              fillColor={`rgba(127, 146, 0, ${androidPulseOpacityFirst * 0.5})`}
            />
            <Circle
              center={{ latitude: startLat, longitude: startLng }}
              radius={androidPulseRadiusSecond}
              strokeWidth={2}
              strokeColor={`rgba(127, 146, 0, ${androidPulseOpacitySecond})`}
              fillColor={`rgba(127, 146, 0, ${androidPulseOpacitySecond * 0.5})`}
            />
          </>
        )}

        {/* User Location Marker */}
        <Marker
          coordinate={{
            latitude: startLat,
            longitude: startLng,
          }}
          anchor={{ x: 0.5, y: 0.5 }}
          tracksViewChanges={true}
        >
          <View style={styles.userMarkerOuter}>
            {Platform.OS !== "android" && (
              <>
                {/* Glowing animated ring */}
                <Animated.View
                  style={[
                    styles.userMarkerGlow,
                    {
                      transform: [{ scale: userPulseScale }],
                      opacity: userPulseOpacity,
                    },
                  ]}
                />
                <Animated.View
                  style={[
                    styles.userMarkerGlow,
                    styles.userMarkerGlowSecond,
                    {
                      transform: [{ scale: userPulseScaleSecond }],
                      opacity: userPulseOpacitySecond,
                    },
                  ]}
                />
              </>
            )}
            {/* Green circle with initial */}
            <Animated.View
              style={[
                styles.userMarkerDot,
                { transform: [{ scale: userDotAnim }] },
              ]}
            >
              <Text style={styles.userMarkerText}>
                {userInitial}
              </Text>
            </Animated.View>
          </View>
        </Marker>

        {/* Group Riders */}
        {riders.filter(r => r.uid !== user?.uid).map((rider) => (
          <Marker key={rider.uid} coordinate={{ latitude: rider.latitude, longitude: rider.longitude }}>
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
              <Text style={{ fontFamily: "Inter_600SemiBold", fontSize: 10, color: "#fff" }}>
                {rider.initial}
              </Text>
            </View>
          </Marker>
        ))}
      </MapView>

      {/* Floating Search Bar & Preset Chips */}
      <View style={[styles.floatingHeader, { top: insets.top + 16 }]}>
        <View style={styles.searchContainerCard}>
          {/* Current Start Location Row */}
          <View style={styles.startLocationRow}>
            <View style={styles.startDot} />
            <Text style={styles.startLocationText}>{currentCity}</Text>
          </View>

          {/* Divider separator */}
          <View style={styles.searchDivider} />

          {/* Destination Search Row */}
          <View style={styles.destinationSearchRow}>
            <Feather name="search" size={20} color={muted} style={styles.searchIcon} />
            <TextInput
              style={styles.searchInput}
              placeholder="Search destination"
              placeholderTextColor={muted}
              value={searchText}
              onChangeText={setSearchText}
              onSubmitEditing={(e) => handleSearchSubmit(e.nativeEvent.text, presets, LOCAL_GEOCODE_DB)}
              returnKeyType="search"
            />
            {searchText.trim().length > 0 ? (
              <Pressable
                style={({ pressed }) => [
                  styles.goButton,
                  pressed && Platform.OS === "ios" && { opacity: 0.7 }
                ]}
                android_ripple={{ color: "rgba(0, 0, 0, 0.15)", borderless: false }}
                onPress={() => handleSearchSubmit(searchText, presets, LOCAL_GEOCODE_DB)}
              >
                <Text style={styles.goButtonText}>Go</Text>
              </Pressable>
            ) : route.destination ? (
              <Pressable onPress={() => { clearRoute(); setSearchText(""); }}>
                <Feather name="x" size={20} color={ink} />
              </Pressable>
            ) : null}
          </View>
        </View>

        {/* Preset chips ScrollView directly below search box */}
        <View style={{ width: "100%" }}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={styles.chipsScrollView}
            contentContainerStyle={styles.chipsContainer}
            onScroll={(e) => {
              setScrollX(e.nativeEvent.contentOffset.x);
            }}
            scrollEventThrottle={16}
            onContentSizeChange={(w) => setContentWidth(w)}
            onLayout={(e) => setScrollViewWidth(e.nativeEvent.layout.width)}
          >
            {presets.map((preset) => {
              const isActive = route.destination === preset.name;
              return (
                <Pressable
                  key={preset.name}
                  style={[
                    styles.chip,
                    isActive && { backgroundColor: accent, borderColor: accent }
                  ]}
                  onPress={() => handleSelectPreset(preset.name, preset.lat, preset.lng)}
                >
                  <Text style={[styles.chipText, isActive && { color: ink }]}>
                    {preset.name}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
          
          {contentWidth > scrollViewWidth && (
            <View style={styles.scrollIndicatorTrack}>
              <View
                style={[
                  styles.scrollIndicatorThumb,
                  {
                    width: (scrollViewWidth / contentWidth) * (scrollViewWidth - 32),
                    transform: [
                      {
                        translateX:
                          (scrollX / Math.max(1, contentWidth - scrollViewWidth)) *
                          ((scrollViewWidth - 32) - (scrollViewWidth / contentWidth) * (scrollViewWidth - 32)),
                      },
                    ],
                  },
                ]}
              />
            </View>
          )}
        </View>
      </View>

      {/* Floating Action Buttons */}
      <View style={[styles.floatingActions, { top: insets.top + 195 }]}>
        <Pressable
          style={({ pressed }) => [styles.floatingBtn, pressed && Platform.OS === "ios" && { opacity: 0.7 }]}
          android_ripple={{ color: "rgba(0, 0, 0, 0.15)", borderless: true, radius: 22 }}
          onPress={handleZoomIn}
        >
          <Feather name="plus" size={20} color={ink} />
        </Pressable>
        <Pressable
          style={({ pressed }) => [styles.floatingBtn, pressed && Platform.OS === "ios" && { opacity: 0.7 }]}
          android_ripple={{ color: "rgba(0, 0, 0, 0.15)", borderless: true, radius: 22 }}
          onPress={handleZoomOut}
        >
          <Feather name="minus" size={20} color={ink} />
        </Pressable>
        <Pressable
          style={({ pressed }) => [styles.floatingBtn, pressed && Platform.OS === "ios" && { opacity: 0.7 }]}
          android_ripple={{ color: "rgba(0, 0, 0, 0.15)", borderless: true, radius: 22 }}
          onPress={handleCenterOnRider}
        >
          <Ionicons name="locate" size={20} color={ink} />
        </Pressable>
        <Pressable
          style={({ pressed }) => [styles.floatingBtn, styles.navigationFloatingBtn, pressed && Platform.OS === "ios" && { opacity: 0.7 }]}
          android_ripple={{ color: "rgba(0, 0, 0, 0.15)", borderless: true, radius: 22 }}
          onPress={handleCenterOnRider}
        >
          <Ionicons name="navigate" size={20} color={ink} />
        </Pressable>
      </View>

      {/* Legend */}
      <View style={[styles.legendContainer, { bottom: height * 0.35 + 12 }]}>
        <View style={styles.legendItem}>
          <View style={[styles.legendDot, { backgroundColor: "#12b886" }]} />
          <Text style={styles.legendText}>Smooth</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.legendDot, { backgroundColor: "#e67700" }]} />
          <Text style={styles.legendText}>Bumpy</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.legendDot, { backgroundColor: "#ff3b3b" }]} />
          <Text style={styles.legendText}>Dangerous</Text>
        </View>
      </View>

      {/* Bottom Sheet */}
      <BottomSheet
        ref={bottomSheetRef}
        index={0}
        snapPoints={snapPoints}
        enablePanDownToClose={false}
        backgroundStyle={styles.bottomSheetBackground}
        handleIndicatorStyle={styles.handleIndicator}
        style={{ zIndex: 999, elevation: 999 }}
        containerStyle={{ zIndex: 999 }}
      >
        <BottomSheetScrollView contentContainerStyle={styles.sheetContent}>
          <View style={styles.sheetHeader}>
            <View>
              <Text style={styles.sheetPreTitle}>AROUND YOU</Text>
              <Text style={styles.sheetTitle}>
                {hazards.length} HAZARD{hazards.length === 1 ? "" : "S"} NEARBY
              </Text>
            </View>
            {hazards.length > 3 && (
              <Pressable
                style={({ pressed }) => [styles.seeAllBtn, pressed && Platform.OS === "ios" && { opacity: 0.7 }]}
                android_ripple={{ color: "rgba(0, 0, 0, 0.15)", borderless: false }}
                onPress={() => router.push("/hazards" as never)}
              >
                <Text style={styles.seeAllText}>See all</Text>
              </Pressable>
            )}
          </View>

          {loading ? (
            <View style={styles.noHazardsCard}>
              <ActivityIndicator size="large" color={accent} style={{ marginBottom: 12 }} />
              <Text style={styles.noHazardsTitle}>Scanning route for hazards...</Text>
              <Text style={styles.noHazardsSubtitle}>Analyzing real-time road conditions</Text>
            </View>
          ) : hazards.length === 0 ? (
            <View style={styles.noHazardsCard}>
              <View style={styles.noHazardsIconCircle}>
                <Feather name="shield" size={32} color={accent} />
              </View>
              <Text style={styles.noHazardsTitle}>No hazards found</Text>
              <Text style={styles.noHazardsSubtitle}>
                This route looks clear based on recent reports. Ride safe!
              </Text>
              <Pressable
                style={styles.solidReportBtn}
                onPress={() => router.push("/hazards" as never)}
              >
                <Text style={styles.solidReportBtnText}>REPORT A HAZARD</Text>
              </Pressable>
            </View>
          ) : (
            <>
              {hazards.slice(0, 3).map((hazard) => {
                const info = hazardTypeInfo[hazard.type] || hazardTypeInfo["Pothole"];
                return (
                  <View key={hazard.id} style={styles.hazardCard}>
                    <View style={[styles.hazardIconCircle, { backgroundColor: info.bgColor }]}>
                      {info.iconType === "feather" && (
                        <Feather name={info.icon as any} size={24} color={info.color} />
                      )}
                      {info.iconType === "ionicons" && (
                        <Ionicons name={info.icon as any} size={24} color={info.color} />
                      )}
                      {info.iconType === "materialcommunity" && (
                        <MaterialCommunityIcons name={info.icon as any} size={24} color={info.color} />
                      )}
                      {info.iconType === "custom" && info.icon === "barricade" && (
                        <ICONS.Barricade size={24} color={info.color} />
                      )}
                      {info.iconType === "custom" && info.icon === "water-logging" && (
                        <ICONS.WaterLogging size={24} color={info.color} />
                      )}
                    </View>
                    <View style={styles.hazardInfo}>
                      <Text style={styles.hazardTitle}>
                        {hazard.type}{hazard.locationName ? ` · ${hazard.locationName}` : ""}
                      </Text>
                      <Text style={styles.hazardDesc}>
                        {hazard.description ? hazard.description : `${hazard.distStr} · ${hazard.reportsCount === 0 ? hazard.reportedBy : `${hazard.reportsCount} reports · By ${hazard.reportedBy}`}`}
                      </Text>
                    </View>
                  </View>
                );
              })}

              {hazards.length <= 3 && (
                <Pressable
                  style={styles.inlineReportBtn}
                  onPress={() => router.push("/hazards" as never)}
                >
                  <Text style={styles.inlineReportBtnText}>+ REPORT A HAZARD</Text>
                </Pressable>
              )}
            </>
          )}
        </BottomSheetScrollView>
      </BottomSheet>
    </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: bg,
  },
  floatingHeader: {
    position: "absolute",
    left: 16,
    right: 16,
    zIndex: 10,
  },
  searchContainerCard: {
    backgroundColor: paper,
    borderRadius: 24,
    paddingHorizontal: 16,
    paddingVertical: 12,
    shadowColor: "#000",
    shadowOpacity: 0.06,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 4,
    borderWidth: 1,
    borderColor: "rgba(17, 25, 35, 0.04)",
  },
  startLocationRow: {
    flexDirection: "row",
    alignItems: "center",
    height: 36,
  },
  startDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: accent,
    marginRight: 12,
    marginLeft: 4,
  },
  startLocationText: {
    fontFamily: "Inter_500Medium",
    fontSize: 15,
    color: ink,
  },
  searchDivider: {
    height: 1,
    backgroundColor: "rgba(17, 25, 35, 0.08)",
    marginVertical: 8,
  },
  destinationSearchRow: {
    flexDirection: "row",
    alignItems: "center",
    height: 36,
  },
  searchIcon: {
    marginRight: 12,
  },
  searchInput: {
    flex: 1,
    fontFamily: "Inter_400Regular",
    fontSize: 15,
    color: ink,
  },
  chipsScrollView: {
    marginTop: 10,
  },
  chipsContainer: {
    flexDirection: "row",
    gap: 8,
    paddingRight: 16,
  },
  chip: {
    backgroundColor: paper,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: "rgba(17, 25, 35, 0.08)",
    shadowColor: "#000",
    shadowOpacity: 0.02,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  chipText: {
    fontFamily: "Inter_500Medium",
    fontSize: 12,
    color: ink,
  },
  floatingActions: {
    position: "absolute",
    right: 16,
    alignItems: "center",
    gap: 12,
    zIndex: 5,
  },
  floatingBtn: {
    width: 44,
    height: 44,
    backgroundColor: paper,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOpacity: 0.06,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 4,
    borderWidth: 1,
    borderColor: "rgba(17, 25, 35, 0.04)",
  },
  navigationFloatingBtn: {
    backgroundColor: accent,
    shadowColor: riderPulse,
    shadowOpacity: 0.22,
    shadowRadius: 10,
    elevation: 6,
  },
  markerContainer: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 3,
    shadowColor: "#ff3b3b",
    shadowOpacity: 0.2,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 6,
  },
  destinationMarker: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "#111923",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 3,
    borderColor: paper,
    shadowColor: ink,
    shadowOpacity: 0.3,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 6,
  },
  legendContainer: {
    position: "absolute",
    left: 16,
    backgroundColor: paper,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
    flexDirection: "row",
    gap: 16,
    shadowColor: "#000",
    shadowOpacity: 0.05,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 4,
    borderWidth: 1,
    borderColor: "rgba(17, 25, 35, 0.04)",
  },
  legendItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  legendDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  legendText: {
    fontFamily: "Inter_500Medium",
    fontSize: 11,
    color: ink,
  },
  bottomSheetBackground: {
    backgroundColor: paper,
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    shadowColor: "#000",
    shadowOpacity: 0.08,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: -4 },
    elevation: 8,
  },
  handleIndicator: {
    backgroundColor: "#e5e7eb",
    width: 40,
    height: 4,
    borderRadius: 2,
  },
  sheetContent: {
    padding: 24,
    paddingTop: 16,
  },
  sheetHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 24,
  },
  sheetPreTitle: {
    fontFamily: "RobotoMono_500Medium",
    fontSize: 10,
    color: muted,
    letterSpacing: 1.5,
    marginBottom: 4,
  },
  sheetTitle: {
    fontFamily: "Oswald_700Bold",
    fontSize: 22,
    color: ink,
    letterSpacing: 0.5,
  },
  seeAllBtn: {
    backgroundColor: accent,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 16,
  },
  seeAllText: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 13,
    color: ink,
  },
  hazardCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: paper,
    borderRadius: 24,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: "rgba(17, 25, 35, 0.04)",
  },
  hazardIconCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 16,
  },
  hazardInfo: {
    flex: 1,
  },
  hazardTitle: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 16,
    color: ink,
    marginBottom: 4,
  },
  hazardDesc: {
    fontFamily: "Inter_400Regular",
    fontSize: 13,
    color: muted,
  },
  goButton: {
    backgroundColor: accent,
    borderRadius: 18,
    paddingHorizontal: 14,
    paddingVertical: 6,
    justifyContent: "center",
    alignItems: "center",
    marginLeft: 8,
  },
  goButtonText: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 13,
    color: ink,
  },
  scrollIndicatorTrack: {
    height: 4,
    backgroundColor: "rgba(17, 25, 35, 0.08)",
    borderRadius: 2,
    marginHorizontal: 16,
    marginTop: 6,
    position: "relative",
  },
  scrollIndicatorThumb: {
    height: 4,
    backgroundColor: "rgba(17, 25, 35, 0.45)",
    borderRadius: 2,
    position: "absolute",
    top: 0,
    left: 0,
  },
  userMarkerOuter: {
    width: 96,
    height: 96,
    justifyContent: "center",
    alignItems: "center",
    overflow: "visible",
  },
  userMarkerGlow: {
    position: "absolute",
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 2,
    borderColor: riderPulse,
    backgroundColor: "rgba(127, 146, 0, 0.24)",
  },
  userMarkerGlowSecond: {
    borderColor: "rgba(127, 146, 0, 0.9)",
    backgroundColor: "rgba(127, 146, 0, 0.18)",
  },
  userMarkerDot: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: "#c7df00",
    borderWidth: 3,
    borderColor: "#ffffff",
    justifyContent: "center",
    alignItems: "center",
    // shadow
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  userMarkerText: {
    color: ink,
    fontFamily: "Inter_600SemiBold",
    fontSize: 11,
  },
  noHazardsCard: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 24,
    paddingHorizontal: 20,
    borderWidth: 1.5,
    borderStyle: "dashed",
    borderColor: accent,
    backgroundColor: "rgba(199, 223, 0, 0.04)",
    borderRadius: 24,
    marginHorizontal: 16,
    marginVertical: 8,
  },
  noHazardsIconCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: "rgba(199, 223, 0, 0.15)",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 12,
  },
  noHazardsTitle: {
    fontFamily: "Oswald_700Bold",
    fontSize: 18,
    color: ink,
    marginBottom: 6,
    textAlign: "center",
  },
  noHazardsSubtitle: {
    fontFamily: "Inter_400Regular",
    fontSize: 13,
    color: muted,
    lineHeight: 18,
    textAlign: "center",
    marginBottom: 18,
  },
  solidReportBtn: {
    backgroundColor: accent,
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 24,
    width: "85%",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 0,
    overflow: "hidden",
  },
  solidReportBtnText: {
    fontFamily: "Oswald_700Bold",
    fontSize: 12,
    color: ink,
    letterSpacing: 1,
  },
  inlineReportBtn: {
    backgroundColor: ink,
    height: 48,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 8,
    marginBottom: 12,
  },
  inlineReportBtnText: {
    fontFamily: "RobotoMono_500Medium",
    fontSize: 12,
    color: paper,
    letterSpacing: 1,
  },
});

const mapStyle = [
  {
    "elementType": "geometry",
    "stylers": [
      { "color": "#f5f5f5" }
    ]
  },
  {
    "elementType": "labels.icon",
    "stylers": [
      { "visibility": "off" }
    ]
  },
  {
    "elementType": "labels.text.fill",
    "stylers": [
      { "color": "#616161" }
    ]
  },
  {
    "elementType": "labels.text.stroke",
    "stylers": [
      { "color": "#f5f5f5" }
    ]
  },
  {
    "featureType": "administrative.land_parcel",
    "elementType": "labels.text.fill",
    "stylers": [
      { "color": "#bdbdbd" }
    ]
  },
  {
    "featureType": "poi",
    "elementType": "geometry",
    "stylers": [
      { "color": "#eeeeee" }
    ]
  },
  {
    "featureType": "poi",
    "elementType": "labels.text.fill",
    "stylers": [
      { "color": "#757575" }
    ]
  },
  {
    "featureType": "road",
    "elementType": "geometry",
    "stylers": [
      { "color": "#ffffff" }
    ]
  },
  {
    "featureType": "road.arterial",
    "elementType": "labels.text.fill",
    "stylers": [
      { "color": "#757575" }
    ]
  },
  {
    "featureType": "road.highway",
    "elementType": "geometry",
    "stylers": [
      { "color": "#dadada" }
    ]
  },
  {
    "featureType": "road.highway",
    "elementType": "labels.text.fill",
    "stylers": [
      { "color": "#616161" }
    ]
  },
  {
    "featureType": "road.local",
    "elementType": "labels.text.fill",
    "stylers": [
      { "color": "#9e9e9e" }
    ]
  },
  {
    "featureType": "transit.line",
    "elementType": "geometry",
    "stylers": [
      { "color": "#e5e5e5" }
    ]
  },
  {
    "featureType": "transit.station",
    "elementType": "geometry",
    "stylers": [
      { "color": "#eeeeee" }
    ]
  },
  {
    "featureType": "water",
    "elementType": "geometry",
    "stylers": [
      { "color": "#c9c9c9" }
    ]
  },
  {
    "featureType": "water",
    "elementType": "labels.text.fill",
    "stylers": [
      { "color": "#9e9e9e" }
    ]
  }
];
