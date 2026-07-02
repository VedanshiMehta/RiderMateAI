import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import * as Location from 'expo-location';

export interface RideContextType {
  isRiding: boolean;
  speed: number;       // KM/H
  distance: number;    // KM
  elapsedTime: number; // Seconds
  score: number;
  startRide: () => Promise<void>;
  endRide: () => void;
}

const RideContext = createContext<RideContextType | undefined>(undefined);

// Haversine formula to calculate distance between two coordinates in KM
const calculateDistance = (lat1: number, lon1: number, lat2: number, lon2: number) => {
  const R = 6371; // Radius of the earth in km
  const dLat = (lat2 - lat1) * (Math.PI / 180);
  const dLon = (lon2 - lon1) * (Math.PI / 180);
  const a = 
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * (Math.PI / 180)) * Math.cos(lat2 * (Math.PI / 180)) * 
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c; 
};

export function RideProvider({ children }: { children: React.ReactNode }) {
  const [isRiding, setIsRiding] = useState(false);
  const [speed, setSpeed] = useState(0);
  const [distance, setDistance] = useState(0);
  const [elapsedTime, setElapsedTime] = useState(0);
  const [score, setScore] = useState(100);

  const locationSubscription = useRef<Location.LocationSubscription | null>(null);
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const lastLocation = useRef<{ latitude: number, longitude: number } | null>(null);

  const startRide = async () => {
    let { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== 'granted') {
      console.warn('Permission to access location was denied');
      return;
    }

    setIsRiding(true);
    setSpeed(0);
    setDistance(0);
    setElapsedTime(0);
    setScore(100);
    lastLocation.current = null;

    // Start chronometer
    timerRef.current = setInterval(() => {
      setElapsedTime((prev) => prev + 1);
    }, 1000);

    // Start GPS Telemetry
    locationSubscription.current = await Location.watchPositionAsync(
      {
        accuracy: Location.Accuracy.BestForNavigation,
        timeInterval: 1000,
        distanceInterval: 1, // update every 1 meter
      },
      (loc) => {
        // Calculate Speed (meters/sec to km/h)
        const currentSpeedMs = loc.coords.speed || 0;
        setSpeed(Math.max(0, currentSpeedMs * 3.6));

        // Calculate Distance
        if (lastLocation.current) {
          const dist = calculateDistance(
            lastLocation.current.latitude,
            lastLocation.current.longitude,
            loc.coords.latitude,
            loc.coords.longitude
          );
          setDistance((prev) => prev + dist);
        }
        
        lastLocation.current = {
          latitude: loc.coords.latitude,
          longitude: loc.coords.longitude,
        };
      }
    );
  };

  const endRide = () => {
    setIsRiding(false);
    if (timerRef.current) clearInterval(timerRef.current);
    if (locationSubscription.current) locationSubscription.current.remove();
    // Keep the final stats on screen until the next ride starts
    setSpeed(0);
  };

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      if (locationSubscription.current) locationSubscription.current.remove();
    };
  }, []);

  return (
    <RideContext.Provider value={{ isRiding, speed, distance, elapsedTime, score, startRide, endRide }}>
      {children}
    </RideContext.Provider>
  );
}

export function useRide() {
  const context = useContext(RideContext);
  if (context === undefined) {
    throw new Error('useRide must be used within a RideProvider');
  }
  return context;
}
