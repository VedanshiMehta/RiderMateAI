import React, { createContext, useContext, useState, useEffect } from "react";
import * as Location from "expo-location";

export interface LocationContextType {
  location: Location.LocationObject | null;
  currentCity: string;
  loadingLocation: boolean;
  refreshLocation: () => Promise<void>;
}

const LocationContext = createContext<LocationContextType | undefined>(undefined);

export function LocationProvider({ children }: { children: React.ReactNode }) {
  const [location, setLocation] = useState<Location.LocationObject | null>(null);
  const [currentCity, setCurrentCity] = useState("Locating...");
  const [loadingLocation, setLoadingLocation] = useState(true);

  const fetchLocation = async () => {
    setLoadingLocation(true);
    try {
      let { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") {
        setCurrentCity("Permission Denied");
        setLoadingLocation(false);
        return;
      }

      let loc = await Location.getCurrentPositionAsync({});
      setLocation(loc);

      const geocode = await Location.reverseGeocodeAsync({
        latitude: loc.coords.latitude,
        longitude: loc.coords.longitude,
      });

      if (geocode && geocode.length > 0) {
        const city = geocode[0].city || geocode[0].district || geocode[0].name || "Current Location";
        setCurrentCity(city);
      } else {
        setCurrentCity("Current Location");
      }
    } catch (e) {
      console.warn("Failed to fetch location context", e);
      setCurrentCity("Current Location");
    } finally {
      setLoadingLocation(false);
    }
  };

  useEffect(() => {
    fetchLocation();
  }, []);

  return (
    <LocationContext.Provider
      value={{
        location,
        currentCity,
        loadingLocation,
        refreshLocation: fetchLocation,
      }}
    >
      {children}
    </LocationContext.Provider>
  );
}

export function useLocation() {
  const context = useContext(LocationContext);
  if (context === undefined) {
    throw new Error("useLocation must be used within a LocationProvider");
  }
  return context;
}
