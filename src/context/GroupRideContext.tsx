import React, { createContext, useContext, useEffect, useState, useRef } from "react";
import { getFirestore, doc, setDoc, updateDoc, onSnapshot, serverTimestamp } from "@react-native-firebase/firestore";
import * as Location from "expo-location";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useAuth } from "./AuthContext";
import { useUser } from "./UserContext";
import { useRoute } from "./RouteContext";

export type GroupRider = {
  uid: string;
  name: string;
  initial: string;
  color: string;
  latitude: number;
  longitude: number;
  speed: number;
  role: string;
  lastUpdated: any;
};

type GroupRideContextType = {
  activeTripId: string | null;
  riders: GroupRider[];
  createTrip: () => Promise<string>;
  joinTrip: (tripId: string) => Promise<void>;
  leaveTrip: () => Promise<void>;
};

const GroupRideContext = createContext<GroupRideContextType | null>(null);

export const useGroupRide = () => {
  const context = useContext(GroupRideContext);
  if (!context) {
    throw new Error("useGroupRide must be used within a GroupRideProvider");
  }
  return context;
};

// Generate a random 6-character code
const generateTripCode = () => {
  return Math.random().toString(36).substring(2, 8).toUpperCase();
};

const COLORS = ["#c7df00", "#ef5350", "#00b060", "#f57c00", "#e53935", "#8e24aa", "#3949ab", "#00acc1"];
const getColorForUid = (uid: string) => {
  let hash = 0;
  for (let i = 0; i < uid.length; i++) {
    hash = uid.charCodeAt(i) + ((hash << 5) - hash);
  }
  return COLORS[Math.abs(hash) % COLORS.length];
};

export const GroupRideProvider = ({ children }: { children: React.ReactNode }) => {
  const { user } = useAuth();
  const { profile } = useUser();
  const { route, setRoute } = useRoute();
  const [activeTripId, setActiveTripId] = useState<string | null>(null);
  const [riders, setRiders] = useState<GroupRider[]>([]);
  const db = getFirestore();
  // Keep track of the local destination to avoid infinite sync loops
  const routeDestRef = useRef(route.destination);
  
  useEffect(() => {
    routeDestRef.current = route.destination;
  }, [route.destination]);

  // Restore active trip from storage on mount
  useEffect(() => {
    const loadSavedTrip = async () => {
      try {
        const savedId = await AsyncStorage.getItem("@ridermate_active_trip");
        if (savedId) {
          setActiveTripId(savedId);
        }
      } catch (e) {
        console.error("Failed to load saved trip", e);
      }
    };
    loadSavedTrip();
  }, []);

  // Helper to get self profile info
  const getSelfRiderData = (lat: number, lng: number, speed: number = 0, role: string = "") => {
    return {
      uid: user?.uid || "anon",
      name: profile?.userName || "You",
      initial: profile?.avatarInitials || (user?.uid ? user.uid.substring(0, 1).toUpperCase() : "Y"),
      color: profile?.avatarBackgroundColor || getColorForUid(user?.uid || "anon"),
      latitude: lat,
      longitude: lng,
      speed,
      role,
      lastUpdated: serverTimestamp(),
    };
  };

  // Create a new trip
  const createTrip = async () => {
    if (!user) throw new Error("Must be logged in to create a trip");
    
    // Get initial location
    let location = await Location.getLastKnownPositionAsync({});
    if (!location) {
      location = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
    }

    const tripId = generateTripCode();
    const selfData = getSelfRiderData(location.coords.latitude, location.coords.longitude, 0, "LEAD");

    await setDoc(doc(db, "trips", tripId), {
      createdAt: serverTimestamp(),
      leadUid: user.uid,
      destination: route.destination,
      destinationLat: route.latitude,
      destinationLng: route.longitude,
      riders: {
        [user.uid]: selfData
      }
    });

    await AsyncStorage.setItem("@ridermate_active_trip", tripId);
    setActiveTripId(tripId);
    return tripId;
  };

  // Join an existing trip
  const joinTrip = async (tripId: string) => {
    if (!user) throw new Error("Must be logged in to join a trip");

    // Get initial location
    let location = await Location.getLastKnownPositionAsync({});
    if (!location) {
      location = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
    }

    const selfData = getSelfRiderData(location.coords.latitude, location.coords.longitude, 0, "");

    const tripRef = doc(db, "trips", tripId.toUpperCase());
    await updateDoc(tripRef, {
      [`riders.${user.uid}`]: selfData
    });

    await AsyncStorage.setItem("@ridermate_active_trip", tripId.toUpperCase());
    setActiveTripId(tripId.toUpperCase());
  };

  const leaveTrip = async () => {
    await AsyncStorage.removeItem("@ridermate_active_trip");
    setActiveTripId(null);
    setRiders([]);
  };

  // Sync trip data when active
  useEffect(() => {
    if (!activeTripId) {
      setRiders([]);
      return;
    }

    const tripRef = doc(db, "trips", activeTripId);
    const unsubscribe = onSnapshot(tripRef, (docSnap) => {
      const exists = typeof docSnap.exists === 'function' ? docSnap.exists() : !!docSnap.exists;
      if (exists) {
        const data = docSnap.data();
        if (data) {
          if (data.riders) {
            // Convert riders object to array
            const ridersArray = Object.values(data.riders) as GroupRider[];
            setRiders(ridersArray);
          }
          
          // Automatically sync route if another user joins, OR if LEAD reloads app
          if (data.destination && data.destination !== routeDestRef.current) {
            if (data.leadUid !== user?.uid || !routeDestRef.current) {
              setRoute(data.destination, data.destinationLat, data.destinationLng);
            }
          }
        }
      } else {
        // Trip deleted or doesn't exist
        setActiveTripId(null);
      }
    });

    return () => unsubscribe();
  }, [activeTripId]);

  // Push location updates when in an active trip
  useEffect(() => {
    if (!activeTripId || !user) return;

    let locationSub: Location.LocationSubscription | null = null;

    const startTracking = async () => {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') return;

      locationSub = await Location.watchPositionAsync(
        {
          accuracy: Location.Accuracy.High,
          timeInterval: 5000, // Update every 5 seconds
          distanceInterval: 10, // Or every 10 meters
        },
        async (location) => {
          try {
            const tripRef = doc(db, "trips", activeTripId);
            const selfData = getSelfRiderData(
              location.coords.latitude, 
              location.coords.longitude,
              location.coords.speed || 0,
              "" // Avoid overwriting role if already LEAD
            );
            
            // Delete the empty role to not overwrite existing roles in firestore
            delete (selfData as any).role;

            await updateDoc(tripRef, {
              [`riders.${user.uid}`]: selfData
            });
          } catch (e) {
            console.error("Failed to update live location:", e);
          }
        }
      );
    };

    startTracking();

    return () => {
      if (locationSub) {
        locationSub.remove();
      }
    };
  }, [activeTripId, user, profile]);

  return (
    <GroupRideContext.Provider value={{ activeTripId, riders, createTrip, joinTrip, leaveTrip }}>
      {children}
    </GroupRideContext.Provider>
  );
};
