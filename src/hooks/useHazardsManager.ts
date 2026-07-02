import { useState, useEffect } from "react";
import * as Location from "expo-location";
import { useUser } from "../context/UserContext";
import { HazardType } from "../services/hazardService";
import { useLocation } from "../context/LocationContext";

export function useHazardsManager(startLat: number, startLng: number) {
  const { profile } = useUser();
  const { location } = useLocation();

  const [isReportModalVisible, setIsReportModalVisible] = useState(false);
  const [selectedType, setSelectedType] = useState<HazardType>("Pothole");
  const [locationNameInput, setLocationNameInput] = useState("");
  const [descriptionInput, setDescriptionInput] = useState("");
  const [reporterNameInput, setReporterNameInput] = useState("");
  const [isAnonymous, setIsAnonymous] = useState(false);
  const [isReporting, setIsReporting] = useState(false);

  const [reportLat, setReportLat] = useState(startLat);
  const [reportLng, setReportLng] = useState(startLng);
  const [isMapPickerVisible, setIsMapPickerVisible] = useState(false);
  const [pickerCoords, setPickerCoords] = useState({ latitude: startLat, longitude: startLng });
  const [pickerRoad, setPickerRoad] = useState("Loading location...");

  const [detectedRoad, setDetectedRoad] = useState("Unknown road");

  useEffect(() => {
    if (location && !isReportModalVisible) {
      setReportLat(location.coords.latitude);
      setReportLng(location.coords.longitude);
      setPickerCoords({ latitude: location.coords.latitude, longitude: location.coords.longitude });
    }
  }, [location, isReportModalVisible]);

  useEffect(() => {
    if (profile?.userName) {
      setReporterNameInput(profile.userName);
    }
  }, [profile]);

  useEffect(() => {
    let active = true;
    async function geocodePicker() {
      try {
        setPickerRoad("Loading location...");
        const geocode = await Location.reverseGeocodeAsync({
          latitude: pickerCoords.latitude,
          longitude: pickerCoords.longitude,
        });
        if (!active) return;
        const road = geocode[0]?.street || geocode[0]?.name || geocode[0]?.district || "Highway segment";
        setPickerRoad(road);
      } catch (e) {
        if (active) {
          setPickerRoad("Custom coordinate");
        }
      }
    }
    if (isMapPickerVisible) {
      geocodePicker();
    }
    return () => {
      active = false;
    };
  }, [pickerCoords, isMapPickerVisible]);

  useEffect(() => {
    async function getRoadName() {
      if (location) {
        try {
          const geocode = await Location.reverseGeocodeAsync({
            latitude: location.coords.latitude,
            longitude: location.coords.longitude,
          });
          const road = geocode[0]?.street || geocode[0]?.name || geocode[0]?.district || "Highway segment";
          setDetectedRoad(road);
          setLocationNameInput(road);
        } catch (e) {
          console.error("Geocoding error for road name", e);
        }
      }
    }
    getRoadName();
  }, [location]);

  return {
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
    detectedRoad, setDetectedRoad
  };
}
