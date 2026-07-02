import { useState, useEffect } from "react";
import * as Location from "expo-location";
import { fetchGoogleRoute, fetchOSRMRoute, Coordinate } from "../services/routingService";
import Constants from "expo-constants";
import { Platform } from "react-native";
import { useRoute } from "../context/RouteContext";

export function useMapManager(
  routeDestination: string | null,
  routeLat: number | null,
  routeLng: number | null,
  startLat: number,
  startLng: number,
  setRoute: (name: string, lat: number, lng: number) => void
) {
  const { routeCoords, setRouteCoords } = useRoute();
  
  const handleSearchSubmit = async (text: string, presets: any[], localDb: any) => {
    const query = text.trim();
    if (!query) return;

    const found = presets.find(
      (p) => p.name.toLowerCase() === query.toLowerCase()
    );

    if (found) {
      setRoute(found.name, found.lat, found.lng);
    } else {
      const normalized = query.toLowerCase().replace(/[^a-z]/g, "");
      if (localDb[normalized]) {
        const coords = localDb[normalized];
        setRoute(query, coords.latitude, coords.longitude);
      } else {
        try {
          const results = await Location.geocodeAsync(query);
          if (results && results.length > 0) {
            setRoute(query, results[0].latitude, results[0].longitude);
          } else {
            console.warn("Could not geocode destination:", query);
          }
        } catch (error) {
          console.warn("Geocoding failed:", error);
        }
      }
    }
  };

  useEffect(() => {
    if (routeLat && routeLng && startLat && startLng) {
      const getRoute = async () => {
        const iosKey = Constants.expoConfig?.ios?.config?.googleMaps?.apiKey;
        const androidKey = Constants.expoConfig?.android?.config?.googleMaps?.apiKey;
        const apiKey = iosKey || androidKey || null;

        let coords = await fetchGoogleRoute(startLat, startLng, routeLat, routeLng, apiKey);
        
        if (!coords) {
          coords = await fetchOSRMRoute(startLat, startLng, routeLat, routeLng);
        }

        if (coords) {
          setRouteCoords(coords);
        } else {
          setRouteCoords([]);
        }
      };
      getRoute();
    } else {
      setRouteCoords([]);
    }
  }, [routeLat, routeLng, startLat, startLng, setRouteCoords]);

  return {
    routeCoords,
    handleSearchSubmit,
  };
}
