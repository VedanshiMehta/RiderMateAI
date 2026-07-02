import React, { createContext, useContext, useEffect, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useLocation } from "./LocationContext";
import { fetchGoogleRoute, fetchOSRMRoute } from "../services/routingService";
import Constants from "expo-constants";
import { Platform } from "react-native";

export type RouteInfo = {
  destination: string | null;
  latitude: number | null;
  longitude: number | null;
};

type RouteContextType = {
  route: RouteInfo;
  setRoute: (destination: string, latitude: number, longitude: number) => void;
  clearRoute: () => void;
  routeCoords: { latitude: number; longitude: number }[];
  setRouteCoords: (coords: { latitude: number; longitude: number }[]) => void;
};

const RouteContext = createContext<RouteContextType | null>(null);

const STORAGE_KEY = "@ridermate_route_info";

export const useRoute = () => {
  const context = useContext(RouteContext);
  if (!context) {
    throw new Error("useRoute must be used within a RouteProvider");
  }
  return context;
};

export const RouteProvider = ({ children }: { children: React.ReactNode }) => {
  const [route, setRouteState] = useState<RouteInfo>({
    destination: null,
    latitude: null,
    longitude: null,
  });
  const [routeCoords, setRouteCoords] = useState<{ latitude: number; longitude: number }[]>([]);
  const { location } = useLocation();

  // Load route from storage on mount
  useEffect(() => {
    async function loadRoute() {
      try {
        const storedValue = await AsyncStorage.getItem(STORAGE_KEY);
        if (storedValue) {
          const parsed = JSON.parse(storedValue);
          if (parsed && typeof parsed === "object") {
            setRouteState({
              destination: parsed.destination || null,
              latitude: parsed.latitude != null ? Number(parsed.latitude) : null,
              longitude: parsed.longitude != null ? Number(parsed.longitude) : null,
            });
          }
        }
      } catch (err) {
        console.error("Failed to load route from AsyncStorage", err);
      }
    }
    loadRoute();
  }, []);

  // Fetch actual road routing geometry globally
  useEffect(() => {
    if (route.latitude === null || route.longitude === null || !location) {
      setRouteCoords([]);
      return;
    }

    let active = true;
    const startLat = location.coords.latitude;
    const startLng = location.coords.longitude;
    const destLat = route.latitude;
    const destLng = route.longitude;
    
    const googleMapsApiKey = Platform.OS === "ios"
      ? Constants.expoConfig?.ios?.config?.googleMapsApiKey
      : Constants.expoConfig?.android?.config?.googleMaps?.apiKey;

    async function fetchRoute() {
      let coords = null;
      if (googleMapsApiKey) {
         coords = await fetchGoogleRoute(startLat, startLng, destLat, destLng, googleMapsApiKey);
      }
      if (!coords || coords.length === 0) {
         coords = await fetchOSRMRoute(startLat, startLng, destLat, destLng);
      }

      if (!active) return;

      setRouteCoords(
        coords && coords.length > 0
          ? coords
          : [
              { latitude: startLat, longitude: startLng },
              { latitude: destLat, longitude: destLng },
            ]
      );
    }

    fetchRoute();

    return () => {
      active = false;
    };
  }, [route.latitude, route.longitude, location?.coords?.latitude, location?.coords?.longitude]);

  const setRoute = async (destination: string, latitude: number, longitude: number) => {
    const newRoute = { destination, latitude, longitude };
    setRouteState(newRoute);
    try {
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(newRoute));
    } catch (err) {
      console.error("Failed to save route to AsyncStorage", err);
    }
  };

  const clearRoute = async () => {
    const emptyRoute = {
      destination: null,
      latitude: null,
      longitude: null,
    };
    setRouteState(emptyRoute);
    try {
      await AsyncStorage.removeItem(STORAGE_KEY);
    } catch (err) {
      console.error("Failed to clear route from AsyncStorage", err);
    }
  };

  return (
    <RouteContext.Provider value={{ route, setRoute, clearRoute, routeCoords, setRouteCoords }}>
      {children}
    </RouteContext.Provider>
  );
};
