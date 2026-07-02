import { Feather, Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React, { useState, useEffect, useMemo } from "react";
import {
  Dimensions,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  ActivityIndicator,
  Modal,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  Alert,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import MapView, { Marker, Polyline, PROVIDER_DEFAULT } from "react-native-maps";
import { LinearGradient } from "expo-linear-gradient";
import * as Location from "expo-location";
import { useUserLocation } from "../../hooks/useUserLocation";
import { useRouteHazards } from "../../hooks/useRouteHazards";
import { useHazardsManager } from "../../hooks/useHazardsManager";
import { useLocation } from "../../context/LocationContext";
import { useHazards } from "../../context/HazardContext";
import { hazardTypeInfo, reportHazard, HazardType } from "../../services/hazardService";
import { useRoute } from "../../context/RouteContext";
import { useUser } from "../../context/UserContext";
import { ICONS } from "../../constants/icons";


const { width } = Dimensions.get("window");

const accent = "#c7df00";
const ink = "#111923";
const muted = "#6b7280";
const paper = "#ffffff";
const bg = "#fcf3f2"; // Slight pinkish tint as in design
const red = "#ff3b3b";
const orange = "#e67700";


export default function HazardsScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { location } = useUserLocation();
  const { route, routeCoords } = useRoute();
  const { profile } = useUser();
  const { currentCity: startCity } = useLocation();
  const userInitial = profile?.avatarInitials || (profile?.userName ? profile.userName.charAt(0).toUpperCase() : "R");
  
  const startLat = typeof location?.coords?.latitude === "number" ? location.coords.latitude : 37.78825;
  const startLng = typeof location?.coords?.longitude === "number" ? location.coords.longitude : -122.4324;
  const { hazards, loading } = useRouteHazards(startLat, startLng);

  const {
    isReportModalVisible, setIsReportModalVisible,
    selectedType, setSelectedType,
    locationNameInput, setLocationNameInput,
    descriptionInput, setDescriptionInput,
    reporterNameInput, setReporterNameInput,
    isAnonymous, setIsAnonymous,
    isReporting, setIsReporting,
    reportLat, setReportLat,
    reportLng, setReportLng,
    isMapPickerVisible, setIsMapPickerVisible,
    pickerCoords, setPickerCoords,
    pickerRoad, setPickerRoad,
    detectedRoad
  } = useHazardsManager(startLat, startLng);
  
  const closestHazard = hazards.length > 0 ? hazards[0] : null;

  const mapRegion = useMemo(() => {
    if (closestHazard) {
      const latDiff = Math.abs(startLat - closestHazard.latitude);
      const lngDiff = Math.abs(startLng - closestHazard.longitude);
      return {
        latitude: (startLat + closestHazard.latitude) / 2,
        longitude: (startLng + closestHazard.longitude) / 2,
        latitudeDelta: Math.max(latDiff * 2.2, 0.015),
        longitudeDelta: Math.max(lngDiff * 2.2, 0.015),
      };
    }
    return {
      latitude: startLat,
      longitude: startLng,
      latitudeDelta: 0.015,
      longitudeDelta: 0.015,
    };
  }, [startLat, startLng, closestHazard]);

  return (
    <LinearGradient 
      colors={["#eb222233", "#ffffff", "#ffffff"]}
      locations={[0, 0.4, 1]}
      style={[styles.container, { paddingTop: insets.top }]}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={styles.headerRow}>
          <Pressable style={styles.backBtn} onPress={() => router.back()}>
            <Feather name="arrow-left" size={20} color={ink} />
          </Pressable>
          <Text style={styles.headerLogo}>RIDR</Text>
        </View>

        <Text style={styles.kicker}>COMMUNITY · HAZARDS</Text>
        <Text style={styles.title}>EYES ON THE ROAD.</Text>
        <Text style={styles.subtitle}>
          Riders mark dangers automatically. You get a heads-up 300m before you reach them.
        </Text>

        {/* Route Planning Banner */}
        {!route.destination ? (
          <View style={styles.planBannerCard}>
            <View style={styles.planBannerRow}>
              <View style={styles.planBannerLeft}>
                <View style={styles.pinCircle}>
                  <Feather name="map-pin" size={16} color={accent} />
                </View>
                <Text style={styles.planBannerText}>
                  No route set — pick a destination for route-specific hazards.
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
                  {startCity} → {route.destination}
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

        {/* Mini Map Card */}
        <View style={styles.mapCard}>
          <MapView
            provider={PROVIDER_DEFAULT}
            style={{ ...StyleSheet.absoluteFill as any }}
            region={mapRegion}
            showsUserLocation={false}
            showsMyLocationButton={false}
            showsCompass={false}
            showsTraffic={true}
            scrollEnabled={false}
            zoomEnabled={false}
            pitchEnabled={false}
            rotateEnabled={false}
            customMapStyle={mapStyle}
          >
            {/* User Location Marker with Initials */}
            <Marker
              coordinate={{
                latitude: startLat,
                longitude: startLng,
              }}
              anchor={{ x: 0.5, y: 0.5 }}
            >
              <View style={styles.userMarkerDot}>
                <Text style={styles.userMarkerText}>
                  {userInitial}
                </Text>
              </View>
            </Marker>

            {hazards.slice(0, 5).map((hazard) => {
              const info = hazardTypeInfo[hazard.type] || hazardTypeInfo["Pothole"];
              return (
                <Marker
                  key={hazard.id}
                  coordinate={{
                    latitude: hazard.latitude,
                    longitude: hazard.longitude,
                  }}
                >
                  <View
                    style={[
                      styles.marker,
                      { backgroundColor: info.color },
                    ]}
                  >
                    {info.iconType === "feather" && (
                      <Feather name={info.icon as any} size={14} color={paper} />
                    )}
                    {info.iconType === "ionicons" && (
                      <Ionicons name={info.icon as any} size={14} color={paper} />
                    )}
                    {info.iconType === "materialcommunity" && (
                      <MaterialCommunityIcons name={info.icon as any} size={14} color={paper} />
                    )}
                    {info.iconType === "custom" && info.icon === "barricade" && (
                      <ICONS.Barricade size={14} color={paper} />
                    )}
                    {info.iconType === "custom" && info.icon === "water-logging" && (
                      <ICONS.WaterLogging size={14} color={paper} />
                    )}
                  </View>
                </Marker>
              );
            })}

            {route.destination && route.latitude && route.longitude && (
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
            )}
          </MapView>
          
          <View style={styles.liveBadge}>
            <Text style={styles.liveText}>LIVE</Text>
          </View>
        </View>

        {/* Closest Alert Card */}
        {closestHazard && (
          <View style={[styles.alertCard, { borderColor: hazardTypeInfo[closestHazard.type]?.color || red }]}>
            <View style={[styles.hazardIconCircle, { backgroundColor: hazardTypeInfo[closestHazard.type]?.bgColor || "rgba(255, 59, 59, 0.12)" }]}>
              {hazardTypeInfo[closestHazard.type]?.iconType === "feather" && <Feather name={hazardTypeInfo[closestHazard.type].icon as any} size={24} color={hazardTypeInfo[closestHazard.type].color} />}
              {hazardTypeInfo[closestHazard.type]?.iconType === "ionicons" && <Ionicons name={hazardTypeInfo[closestHazard.type].icon as any} size={24} color={hazardTypeInfo[closestHazard.type].color} />}
              {hazardTypeInfo[closestHazard.type]?.iconType === "materialcommunity" && <MaterialCommunityIcons name={hazardTypeInfo[closestHazard.type].icon as any} size={24} color={hazardTypeInfo[closestHazard.type].color} />}
               {hazardTypeInfo[closestHazard.type]?.iconType === "custom" && hazardTypeInfo[closestHazard.type]?.icon === "barricade" && <ICONS.Barricade size={24} color={hazardTypeInfo[closestHazard.type].color} />}
              {hazardTypeInfo[closestHazard.type]?.iconType === "custom" && hazardTypeInfo[closestHazard.type]?.icon === "water-logging" && <ICONS.WaterLogging size={24} color={hazardTypeInfo[closestHazard.type].color} />}
            </View>
            <View style={styles.alertInfo}>
              <Text style={[styles.alertTitle, { color: hazardTypeInfo[closestHazard.type]?.color }]}>
                {closestHazard.type.toUpperCase()}{closestHazard.locationName ? ` · ${closestHazard.locationName.toUpperCase()}` : ""}
              </Text>
              <Text style={styles.alertDesc}>
                {closestHazard.reportsCount === 0 ? closestHazard.reportedBy : `Reported by ${closestHazard.reportedBy} · ${closestHazard.reportsCount} reports`}
              </Text>
            </View>
            <Text style={[styles.alertValue, { color: hazardTypeInfo[closestHazard.type]?.color }]}>{closestHazard.distStr.replace(/[a-zA-Z]/g, '')}</Text>
          </View>
        )}

        {/* Stats Row */}
        <View style={styles.statsRow}>
          <View style={styles.statCard}>
            <Text style={[styles.statValue, { color: red }]}>{hazards.length}</Text>
            <Text style={styles.statLabel}>NEARBY</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={[styles.statValue, { color: accent }]}>28</Text>
            <Text style={styles.statLabel}>YOU LOGGED</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={[styles.statValue, { color: ink }]}>9.4K</Text>
            <Text style={styles.statLabel}>RIDERS</Text>
          </View>
        </View>

        {/* Recent List */}
        <View style={styles.recentSection}>
          <Text style={styles.recentTitle}>RECENT ON YOUR ROUTE</Text>
          {hazards.length === 0 ? (
            <View style={styles.emptyContainer}>
              <View style={styles.emptyIconCircle}>
                <Feather name="shield" size={32} color={muted} />
              </View>
              <Text style={styles.emptyTitle}>All Clear on Your Route</Text>
              <Text style={styles.emptySubtitle}>
                No hazards reported on this route yet. Be the first to report any potholes, gravel patches, water-logging, or accident zones to help fellow riders stay safe.
              </Text>
            </View>
          ) : (
            hazards.map((item) => {
              const info = hazardTypeInfo[item.type] || hazardTypeInfo["Pothole"];
              return (
                <View key={item.id} style={styles.recentCard}>
                  <View style={[styles.hazardIconCircle, { backgroundColor: info.bgColor }]}>
                    {info.iconType === "feather" && (
                      <Feather name={info.icon as any} size={20} color={info.color} />
                    )}
                    {info.iconType === "ionicons" && (
                      <Ionicons name={info.icon as any} size={20} color={info.color} />
                    )}
                    {info.iconType === "materialcommunity" && (
                      <MaterialCommunityIcons name={info.icon as any} size={20} color={info.color} />
                    )}
                    {info.iconType === "custom" && info.icon === "barricade" && (
                      <ICONS.Barricade size={20} color={info.color} />
                    )}
                    {info.iconType === "custom" && info.icon === "water-logging" && (
                      <ICONS.WaterLogging size={20} color={info.color} />
                    )}
                  </View>
                  <View style={styles.recentInfo}>
                    <Text style={styles.recentItemTitle}>
                      {item.type}{item.locationName ? ` · ${item.locationName}` : ""}
                    </Text>
                    <Text style={styles.recentItemDesc}>
                      {item.description ? item.description : (item.reportsCount === 0 ? item.reportedBy : `${item.reportsCount} reports · By ${item.reportedBy}`)}
                    </Text>
                  </View>
                  <Text style={[styles.recentItemDist, { color: info.color }]}>{item.distStr}</Text>
                </View>
              );
            })
          )}
        </View>
      </ScrollView>

      {/* Floating Action Button */}
      {!isReportModalVisible && (
        <View style={[styles.fabContainer, { paddingBottom: Math.max(insets.bottom, 24) }]}>
          <Pressable 
            style={styles.fab}
            onPress={() => {
              setLocationNameInput(detectedRoad);
              setIsReportModalVisible(true);
            }}
          >
            <Text style={styles.fabText}>+ REPORT A HAZARD</Text>
          </Pressable>
        </View>
      )}

      {/* Report Hazard Modal (Full Screen Screen) */}
      <Modal
        visible={isReportModalVisible}
        animationType="slide"
        transparent={false}
        onRequestClose={() => setIsReportModalVisible(false)}
      >
        <LinearGradient 
          colors={["#eb222233", "#ffffff", "#ffffff"]}
          locations={[0, 0.4, 1]}
          style={[styles.fullScreenContainer, { paddingTop: insets.top, paddingBottom: Math.max(insets.bottom, 16) }]}
        >
          <View style={styles.fullScreenHeader}>
            <Pressable 
              style={styles.backBtn}
              onPress={() => setIsReportModalVisible(false)}
            >
              <Feather name="arrow-left" size={20} color={ink} />
            </Pressable>
            <Text style={styles.headerLogo}>RIDR</Text>
          </View>

          <KeyboardAvoidingView
            behavior={Platform.OS === "ios" ? "padding" : "height"}
            style={{ flex: 1 }}
          >
            <ScrollView 
              contentContainerStyle={styles.fullScreenScrollContent}
              showsVerticalScrollIndicator={false}
            >
              <Text style={styles.kicker}>COMMUNITY · HAZARDS</Text>
              <Text style={styles.title}>REPORT A HAZARD</Text>
              {/* Category Selector */}
              <Text style={styles.modalSectionTitle}>HAZARD TYPE</Text>
              <View style={styles.categoryGrid}>
                {(["Pothole", "Gravel patch", "Water-logging", "Accident zone"] as HazardType[]).map((type) => {
                  const info = hazardTypeInfo[type];
                  const isSelected = selectedType === type;
                  return (
                    <Pressable
                      key={type}
                      style={[
                        styles.categoryCard,
                        { backgroundColor: info.bgColor },
                        isSelected && { borderColor: info.color, borderWidth: 2 }
                      ]}
                      onPress={() => setSelectedType(type)}
                    >
                      <View style={[styles.categoryIconWrap, { backgroundColor: info.color }]}>
                        {info.icon === "water-logging" ? (
                          <ICONS.WaterLogging size={20} color={paper} />
                        ) : info.icon === "barricade" ? (
                          <ICONS.Barricade size={20} color={paper} />
                        ) : info.iconType === "feather" ? (
                          <Feather name={info.icon as any} size={20} color={paper} />
                        ) : info.iconType === "ionicons" ? (
                          <Ionicons name={info.icon as any} size={20} color={paper} />
                        ) : (
                          <MaterialCommunityIcons name={info.icon as any} size={20} color={paper} />
                        )}
                      </View>
                      <Text style={[styles.categoryLabel, { color: ink }]}>
                        {type}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              {/* Location Input */}
              <View style={styles.rowBetween}>
                <Text style={styles.modalSectionTitle}>LOCATION DESCRIPTION</Text>
                <Pressable 
                  style={styles.changeLocBtn}
                  onPress={() => {
                    setPickerCoords({ latitude: reportLat, longitude: reportLng });
                    setIsMapPickerVisible(true);
                  }}
                >
                  <Text style={styles.changeLocBtnText}>Change Location</Text>
                </Pressable>
              </View>
              <Pressable 
                style={styles.inputContainer}
                onPress={() => {
                  setPickerCoords({ latitude: reportLat, longitude: reportLng });
                  setIsMapPickerVisible(true);
                }}
              >
                <Feather name="map-pin" size={16} color={muted} style={styles.inputIcon} />
                <TextInput
                  style={[styles.textInput, { color: ink }]}
                  value={locationNameInput}
                  placeholder="Select location on map..."
                  placeholderTextColor={muted}
                  editable={false}
                  pointerEvents="none"
                />
              </Pressable>
              {(reportLat !== startLat || reportLng !== startLng) && (
                <Text style={styles.customCoordsHint}>
                  Custom coordinates: {reportLat.toFixed(5)}, {reportLng.toFixed(5)}
                </Text>
              )}

              {/* Reporter Name Input */}
              <View style={styles.rowBetween}>
                <Text style={styles.modalSectionTitle}>REPORTER NAME</Text>
                <Pressable 
                  style={styles.anonToggle}
                  onPress={() => {
                    setIsAnonymous(!isAnonymous);
                    if (!isAnonymous) {
                      setReporterNameInput(profile?.userName || "");
                    } else {
                      setReporterNameInput("Anonymous");
                    }
                  }}
                >
                  <Text style={[styles.anonToggleText, { color: isAnonymous ? accent : muted }]}>
                    {isAnonymous ? "✓ Anonymous mode" : "Report anonymously?"}
                  </Text>
                </Pressable>
              </View>
              <View style={[styles.inputContainer, isAnonymous && { opacity: 0.6 }]}>
                <Feather name="user" size={16} color={muted} style={styles.inputIcon} />
                <TextInput
                  style={styles.textInput}
                  value={reporterNameInput}
                  onChangeText={setReporterNameInput}
                  placeholder="Your username or alias"
                  placeholderTextColor={muted}
                  editable={!isAnonymous}
                />
              </View>

              {/* Notes Description Input */}
              <Text style={styles.modalSectionTitle}>ADDITIONAL DETAILS (OPTIONAL)</Text>
              <View style={[styles.inputContainer, styles.textAreaContainer]}>
                <TextInput
                  style={[styles.textInput, styles.textArea]}
                  value={descriptionInput}
                  onChangeText={setDescriptionInput}
                  placeholder="e.g., Deep hole in the left lane, avoid driving fast..."
                  placeholderTextColor={muted}
                  multiline={true}
                  numberOfLines={3}
                />
              </View>

            </ScrollView>

            {/* Sticky Submit Button Container */}
            <View style={styles.submitBtnStickyContainer}>
              <Pressable
                style={[styles.submitBtn, { marginTop: 0 }]}
                disabled={isReporting}
                onPress={async () => {
                  if (!locationNameInput.trim()) {
                    Alert.alert("Missing Location", "Please enter a location name/description.");
                    return;
                  }
                  setIsReporting(true);
                  try {
                    const reportedBy = reporterNameInput.trim() || "Anonymous";
                    await reportHazard(
                      selectedType,
                      reportLat,
                      reportLng,
                      reportedBy,
                      locationNameInput.trim(),
                      descriptionInput.trim()
                    );
                    
                    // Reset inputs
                    setDescriptionInput("");
                    setIsReportModalVisible(false);
                    Alert.alert("Hazard Reported", "Thank you for helping keep the roads safe for other riders!");
                  } catch (e) {
                    console.error(e);
                    Alert.alert("Error", "Failed to submit hazard report. Please try again.");
                  } finally {
                    setIsReporting(false);
                  }
                }}
              >
                {isReporting ? (
                  <ActivityIndicator color={paper} />
                ) : (
                  <Text style={styles.submitBtnText}>SUBMIT HAZARD REPORT</Text>
                )}
              </Pressable>
            </View>
          </KeyboardAvoidingView>

          {/* ─── Map Location Picker (inline overlay, avoids nested-Modal bug on Android) ─── */}
          {isMapPickerVisible && (
            <View style={styles.pickerOverlay}>
              <MapView
                provider={PROVIDER_DEFAULT}
                style={StyleSheet.absoluteFill}
                initialRegion={{
                  latitude: pickerCoords.latitude,
                  longitude: pickerCoords.longitude,
                  latitudeDelta: 0.005,
                  longitudeDelta: 0.005,
                }}
                onRegionChangeComplete={(region) => {
                  setPickerCoords({
                    latitude: region.latitude,
                    longitude: region.longitude,
                  });
                }}
                customMapStyle={mapStyle}
              />

              {/* Static Center Pin */}
              <View style={styles.crosshairContainer} pointerEvents="none">
                <Ionicons name="location" size={40} color={red} />
                <View style={styles.crosshairDot} />
              </View>

              {/* Header Panel */}
              <View style={[styles.pickerHeader, { paddingTop: Math.max(insets.top, 16) }]}>
                <Pressable
                  style={styles.pickerBackBtn}
                  onPress={() => setIsMapPickerVisible(false)}
                >
                  <Feather name="arrow-left" size={20} color={ink} />
                </Pressable>
                <Text style={styles.pickerHeaderText}>DRAG MAP TO PINPOINT</Text>
              </View>

              {/* Bottom Confirm Card */}
              <View style={[styles.pickerConfirmCard, { paddingBottom: Math.max(insets.bottom, 24) }]}>
                <Text style={styles.pickerCardLabel}>SELECTED LOCATION</Text>
                <View style={styles.pickerRoadRow}>
                  <Feather name="map-pin" size={16} color={accent} style={styles.pickerRoadIcon} />
                  <Text style={styles.pickerRoadText} numberOfLines={2}>
                    {pickerRoad}
                  </Text>
                </View>
                <Text style={styles.pickerCoordsText}>
                  {pickerCoords.latitude.toFixed(6)}, {pickerCoords.longitude.toFixed(6)}
                </Text>

                <View style={styles.pickerButtonRow}>
                  <Pressable
                    style={styles.pickerCancelBtn}
                    onPress={() => setIsMapPickerVisible(false)}
                  >
                    <Text style={styles.pickerCancelBtnText}>CANCEL</Text>
                  </Pressable>
                  <Pressable
                    style={styles.pickerConfirmBtn}
                    onPress={() => {
                      setReportLat(pickerCoords.latitude);
                      setReportLng(pickerCoords.longitude);
                      setLocationNameInput(pickerRoad);
                      setIsMapPickerVisible(false);
                    }}
                  >
                    <Text style={styles.pickerConfirmBtnText}>CONFIRM POSITION</Text>
                  </Pressable>
                </View>
              </View>
            </View>
          )}
        </LinearGradient>
      </Modal>

    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 120, // space for FAB
  },
  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 24,
  },
  backBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: paper,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOpacity: 0.04,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
    borderWidth: 1,
    borderColor: "rgba(17,25,35,0.04)",
  },
  headerLogo: {
    fontFamily: "RobotoMono_500Medium",
    fontSize: 12,
    color: muted,
    letterSpacing: 2,
  },
  kicker: {
    fontFamily: "RobotoMono_500Medium",
    fontSize: 12,
    color: "#9cae00",
    letterSpacing: 2,
    marginBottom: 8,
  },
  title: {
    fontFamily: "Oswald_700Bold",
    fontSize: 32,
    color: ink,
    letterSpacing: 0.5,
    marginBottom: 12,
  },
  subtitle: {
    fontFamily: "Inter_400Regular",
    fontSize: 15,
    color: "#4b5563",
    lineHeight: 22,
    marginBottom: 32,
  },
  mapCard: {
    height: 200,
    backgroundColor: "#f7f8f4",
    borderRadius: 24,
    overflow: "hidden",
    marginBottom: 16,
    borderWidth: 1,
    borderColor: "rgba(17,25,35,0.04)",
  },
  liveBadge: {
    position: "absolute",
    top: 16,
    left: 16,
    backgroundColor: paper,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
    shadowColor: "#000",
    shadowOpacity: 0.05,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
  },
  liveText: {
    fontFamily: "RobotoMono_500Medium",
    fontSize: 10,
    color: ink,
    letterSpacing: 1,
  },
  marker: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: paper,
    shadowColor: "#000",
    shadowOpacity: 0.15,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
  },
  alertCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: paper,
    borderRadius: 24,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: "rgba(255, 59, 59, 0.3)",
    shadowColor: red,
    shadowOpacity: 0.05,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
  },
  hazardIconCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 16,
  },
  alertInfo: {
    flex: 1,
  },
  alertTitle: {
    fontFamily: "Oswald_700Bold",
    fontSize: 16,
    color: red,
    letterSpacing: 0.5,
    marginBottom: 4,
  },
  alertDesc: {
    fontFamily: "Inter_400Regular",
    fontSize: 12,
    color: muted,
    lineHeight: 16,
  },
  alertValue: {
    fontFamily: "RobotoMono_500Medium",
    fontSize: 24,
    color: red,
    marginLeft: 8,
  },
  statsRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 32,
    gap: 12,
  },
  statCard: {
    flex: 1,
    backgroundColor: "#f3efe8", // grayish beige
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: "rgba(17,25,35,0.03)",
  },
  statValue: {
    fontFamily: "Oswald_700Bold",
    fontSize: 24,
    marginBottom: 4,
  },
  statLabel: {
    fontFamily: "RobotoMono_500Medium",
    fontSize: 9,
    color: muted,
    letterSpacing: 1,
  },
  recentSection: {
    backgroundColor: paper,
    borderRadius: 32,
    padding: 24,
    borderWidth: 1,
    borderColor: "rgba(17,25,35,0.04)",
  },
  recentTitle: {
    fontFamily: "RobotoMono_500Medium",
    fontSize: 10,
    color: muted,
    letterSpacing: 1.5,
    marginBottom: 20,
  },
  recentCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#f7f8f4",
    borderRadius: 20,
    padding: 12,
    marginBottom: 12,
  },
  recentInfo: {
    flex: 1,
  },
  recentItemTitle: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 14,
    color: ink,
    marginBottom: 4,
  },
  recentItemDesc: {
    fontFamily: "Inter_400Regular",
    fontSize: 12,
    color: muted,
  },
  recentItemDist: {
    fontFamily: "RobotoMono_500Medium",
    fontSize: 11,
    marginLeft: 8,
  },
  fabContainer: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    alignItems: "center",
    paddingHorizontal: 16,
    backgroundColor: "transparent",
  },
  fab: {
    width: "100%",
    height: 56,
    backgroundColor: accent,
    borderRadius: 28,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: accent,
    shadowOpacity: 0.3,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 8,
  },
  fabText: {
    fontFamily: "Oswald_700Bold",
    fontSize: 16,
    color: ink,
    letterSpacing: 0.5,
  },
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
  userMarkerDot: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: accent,
    borderWidth: 3,
    borderColor: paper,
    justifyContent: "center",
    alignItems: "center",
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
  emptyContainer: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 32,
    paddingHorizontal: 16,
  },
  emptyIconCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: "#f3efe8",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
    borderWidth: 1,
    borderColor: "rgba(17,25,35,0.03)",
  },
  emptyTitle: {
    fontFamily: "Oswald_700Bold",
    fontSize: 20,
    color: ink,
    marginBottom: 8,
    textAlign: "center",
  },
  emptySubtitle: {
    fontFamily: "Inter_400Regular",
    fontSize: 13,
    color: muted,
    lineHeight: 18,
    textAlign: "center",
    marginBottom: 20,
  },
  emptyReportButton: {
    backgroundColor: accent,
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "rgba(17,25,35,0.05)",
  },
  emptyReportButtonText: {
    fontFamily: "RobotoMono_500Medium",
    fontSize: 11,
    color: ink,
    letterSpacing: 0.5,
  },
  modalOverlay: {
    flex: 1,
    justifyContent: "flex-end",
  },
  modalBackdrop: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: "rgba(17, 25, 35, 0.4)",
  },
  modalSheet: {
    backgroundColor: paper,
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    maxHeight: "85%",
    padding: 24,
    paddingBottom: 36,
    shadowColor: "#000",
    shadowOpacity: 0.15,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: -4 },
    elevation: 10,
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: "rgba(17, 25, 35, 0.05)",
    paddingBottom: 12,
  },
  modalTitle: {
    fontFamily: "Oswald_700Bold",
    fontSize: 20,
    color: ink,
    letterSpacing: 0.5,
  },
  modalCloseBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "#f3efe8",
    alignItems: "center",
    justifyContent: "center",
  },
  modalScrollContent: {
    paddingBottom: 24,
  },
  modalSectionTitle: {
    fontFamily: "RobotoMono_500Medium",
    fontSize: 10,
    color: muted,
    letterSpacing: 1.5,
    marginTop: 12,
    marginBottom: 8,
  },
  categoryGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
    marginBottom: 8,
  },
  categoryCard: {
    width: (width - 48 - 12) / 2,
    padding: 16,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: "transparent",
  },
  categoryIconWrap: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 8,
  },
  categoryLabel: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 13,
    textAlign: "center",
  },
  inputContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#f7f8f4",
    borderRadius: 16,
    paddingHorizontal: 16,
    height: 52,
    borderWidth: 1,
    borderColor: "rgba(17,25,35,0.06)",
    marginBottom: 8,
  },
  inputIcon: {
    marginRight: 12,
  },
  textInput: {
    flex: 1,
    fontFamily: "Inter_400Regular",
    fontSize: 14,
    color: ink,
    height: "100%",
  },
  rowBetween: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 12,
  },
  anonToggle: {
    paddingVertical: 4,
  },
  anonToggleText: {
    fontFamily: "Inter_500Medium",
    fontSize: 11,
    letterSpacing: -0.2,
  },
  textAreaContainer: {
    height: 80,
    alignItems: "flex-start",
    paddingVertical: 12,
  },
  textArea: {
    height: "100%",
    textAlignVertical: "top",
  },
  submitBtn: {
    backgroundColor: ink,
    height: 52,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 20,
    shadowColor: ink,
    shadowOpacity: 0.15,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
  },
  submitBtnText: {
    fontFamily: "RobotoMono_500Medium",
    fontSize: 13,
    color: paper,
    letterSpacing: 1,
  },
  changeLocBtn: {
    paddingVertical: 4,
    paddingHorizontal: 8,
  },
  changeLocBtnText: {
    fontFamily: "Inter_500Medium",
    fontSize: 12,
    color: "#839400",
  },
  customCoordsHint: {
    fontFamily: "RobotoMono_500Medium",
    fontSize: 10,
    color: "#839400",
    marginTop: -4,
    marginBottom: 8,
    marginLeft: 4,
  },
  pickerContainer: {
    flex: 1,
    backgroundColor: paper,
  },
  pickerOverlay: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: paper,
    zIndex: 100,
    elevation: 100,
  },
  crosshairContainer: {
    position: "absolute",
    top: "50%",
    left: "50%",
    marginLeft: -20,
    marginTop: -40,
    alignItems: "center",
    justifyContent: "center",
  },
  crosshairDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: ink,
    marginTop: -4,
  },
  pickerHeader: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 12,
    zIndex: 10,
  },
  pickerBackBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: paper,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  pickerHeaderText: {
    fontFamily: "RobotoMono_500Medium",
    fontSize: 12,
    color: ink,
    letterSpacing: 1,
    marginLeft: 12,
    backgroundColor: "rgba(255,255,255,0.85)",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    overflow: "hidden",
  },
  pickerConfirmCard: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: paper,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    padding: 24,
    shadowColor: "#000",
    shadowOpacity: 0.1,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: -4 },
    elevation: 10,
  },
  pickerCardLabel: {
    fontFamily: "RobotoMono_500Medium",
    fontSize: 10,
    color: muted,
    letterSpacing: 1.5,
    marginBottom: 8,
  },
  pickerRoadRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 6,
  },
  pickerRoadIcon: {
    marginRight: 8,
  },
  pickerRoadText: {
    fontFamily: "Oswald_700Bold",
    fontSize: 18,
    color: ink,
    flex: 1,
  },
  pickerCoordsText: {
    fontFamily: "RobotoMono_500Medium",
    fontSize: 11,
    color: muted,
    marginBottom: 20,
  },
  pickerButtonRow: {
    flexDirection: "row",
    gap: 12,
  },
  pickerCancelBtn: {
    flex: 1,
    height: 50,
    borderRadius: 14,
    backgroundColor: "#f3efe8",
    alignItems: "center",
    justifyContent: "center",
  },
  pickerCancelBtnText: {
    fontFamily: "RobotoMono_500Medium",
    fontSize: 12,
    color: ink,
    letterSpacing: 0.5,
  },
  pickerConfirmBtn: {
    flex: 2,
    height: 50,
    borderRadius: 14,
    backgroundColor: accent,
    alignItems: "center",
    justifyContent: "center",
  },
  pickerConfirmBtnText: {
    fontFamily: "RobotoMono_500Medium",
    fontSize: 12,
    color: ink,
    letterSpacing: 0.5,
  },
  fullScreenContainer: {
    flex: 1,
  },
  fullScreenHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    height: 56,
    paddingHorizontal: 24,
    marginBottom: 8,
  },
  fullScreenScrollContent: {
    paddingHorizontal: 24,
    paddingTop: 8,
    paddingBottom: 48,
  },
  submitBtnStickyContainer: {
    paddingHorizontal: 24,
    paddingTop: 12,
    paddingBottom: 12,
    backgroundColor: paper,
    borderTopWidth: 1,
    borderTopColor: "rgba(17, 25, 35, 0.04)",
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
