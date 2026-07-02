import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import MapView, { Marker, Polyline, PROVIDER_DEFAULT } from 'react-native-maps';
import { Feather, Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { useAuth } from '../../context/AuthContext';
import { useUser } from '../../context/UserContext';
import { getFirestore, doc, onSnapshot } from '@react-native-firebase/firestore';
import * as Location from 'expo-location';

const primaryGreen = "#00a859";
const ink = "#111923";
const paper = "#ffffff";
const muted = "#65707d";

// Mock user location (e.g. at home)
const USER_LOCATION = {
  latitude: 19.107, 
  longitude: 72.827,
};

// Mock bike location (e.g. parked a few streets away)
const BIKE_LOCATION = {
  latitude: 19.112, 
  longitude: 72.831,
};

export default function FindBikeScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const { profile } = useUser();
  
  const [userLocation, setUserLocation] = useState(USER_LOCATION);
  const [bikeLocation, setBikeLocation] = useState(BIKE_LOCATION);
  const [distance, setDistance] = useState<string>("--");
  const [isLoading, setIsLoading] = useState(true);

  // 1. Fetch User's Live Phone Location
  useEffect(() => {
    (async () => {
      let { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        console.error('Permission to access location was denied');
        return;
      }

      // Start watching position
      const subscription = await Location.watchPositionAsync(
        { accuracy: Location.Accuracy.High, timeInterval: 5000, distanceInterval: 10 },
        (loc) => {
          setUserLocation({
            latitude: loc.coords.latitude,
            longitude: loc.coords.longitude,
          });
        }
      );
      
      return () => subscription.remove();
    })();
  }, []);

  // 2. Fetch Bike's Live IoT Location from Firestore
  useEffect(() => {
    if (!user) return;
    const db = getFirestore();
    const unsubscribe = onSnapshot(doc(db, "users", user.uid), (documentSnapshot) => {
      const data = documentSnapshot.data();
      if (data && data.bikeLocation) {
        setBikeLocation({
          latitude: data.bikeLocation.latitude,
          longitude: data.bikeLocation.longitude,
        });
      }
      setIsLoading(false);
    });

    return () => unsubscribe();
  }, [user]);
  
  // Calculate a bounding box for the map to show both markers
  const region = {
    latitude: (userLocation.latitude + bikeLocation.latitude) / 2,
    longitude: (userLocation.longitude + bikeLocation.longitude) / 2,
    latitudeDelta: Math.abs(userLocation.latitude - bikeLocation.latitude) * 2.5 || 0.05,
    longitudeDelta: Math.abs(userLocation.longitude - bikeLocation.longitude) * 2.5 || 0.05,
  };

  return (
    <View style={styles.container}>
      {/* Map View */}
      <MapView
        provider={PROVIDER_DEFAULT}
        style={StyleSheet.absoluteFill}
        initialRegion={region}
        showsUserLocation={false}
      >
        {/* Route Line */}
        <Polyline
          coordinates={[userLocation, bikeLocation]}
          strokeColor={primaryGreen}
          strokeWidth={3}
          lineDashPattern={[5, 5]}
        />
        
        {/* User Marker */}
        <Marker coordinate={userLocation}>
          <View style={styles.userMarker}>
            <View style={styles.userMarkerInner} />
          </View>
        </Marker>

        {/* Bike Marker */}
        <Marker coordinate={bikeLocation}>
          <View style={styles.bikeMarkerContainer}>
            <View style={styles.bikeMarker}>
              <Ionicons name="bicycle" size={20} color={paper} />
            </View>
            <View style={styles.markerPulse} />
          </View>
        </Marker>
      </MapView>

      {/* Floating Header */}
      <LinearGradient
        colors={['rgba(255,255,255,1)', 'rgba(255,255,255,0)']}
        style={[styles.headerGradient, { paddingTop: insets.top + 10 }]}
      >
        <Pressable style={styles.backBtn} onPress={() => router.back()}>
          <Feather name="arrow-left" size={20} color={ink} />
        </Pressable>
        <Text style={styles.headerTitle}>FIND MY BIKE</Text>
        <View style={{ width: 44 }} />
      </LinearGradient>

      {/* Bottom Info Card */}
      <View style={[styles.bottomCard, { paddingBottom: insets.bottom + 20 }]}>
        <View style={styles.cardHeader}>
          <View>
            <Text style={styles.bikeName}>Royal Enfield Classic 350</Text>
            <Text style={styles.lastSeen}>Last seen just now</Text>
          </View>
          <View style={styles.batteryBadge}>
            <Ionicons name="battery-half" size={14} color="#8db000" />
            <Text style={styles.batteryText}>12.4V</Text>
          </View>
        </View>

        <View style={styles.statsRow}>
          <View style={styles.statBox}>
            <Text style={styles.statValue}>850</Text>
            <Text style={styles.statLabel}>METERS AWAY</Text>
          </View>
          <View style={styles.statBox}>
            <Text style={styles.statValue}>11</Text>
            <Text style={styles.statLabel}>MIN WALK</Text>
          </View>
        </View>

        <Pressable style={styles.actionBtn}>
          <Ionicons name="navigate-outline" size={20} color={paper} style={{ marginRight: 8 }} />
          <Text style={styles.actionBtnText}>GET DIRECTIONS</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#e6e6e6',
  },
  headerGradient: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingBottom: 40,
    zIndex: 10,
  },
  backBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: paper,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: ink,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  headerTitle: {
    fontFamily: 'Oswald_700Bold',
    fontSize: 18,
    color: ink,
    letterSpacing: 1,
  },
  userMarker: {
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: 'rgba(0, 122, 255, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  userMarkerInner: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#007AFF',
    borderWidth: 1.5,
    borderColor: paper,
  },
  bikeMarkerContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    width: 60,
    height: 60,
  },
  bikeMarker: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: primaryGreen,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: paper,
    zIndex: 2,
    shadowColor: primaryGreen,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 5,
  },
  markerPulse: {
    position: 'absolute',
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: 'rgba(0, 168, 89, 0.2)',
    zIndex: 1,
  },
  bottomCard: {
    position: 'absolute',
    bottom: 20,
    left: 20,
    right: 20,
    backgroundColor: paper,
    borderRadius: 24,
    padding: 24,
    shadowColor: ink,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.15,
    shadowRadius: 24,
    elevation: 10,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 24,
  },
  bikeName: {
    fontFamily: 'Oswald_700Bold',
    fontSize: 20,
    color: ink,
    marginBottom: 4,
  },
  lastSeen: {
    fontFamily: 'Inter_400Regular',
    fontSize: 13,
    color: muted,
  },
  batteryBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f7faf3',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(141, 176, 0, 0.2)',
  },
  batteryText: {
    fontFamily: 'RobotoMono_500Medium',
    fontSize: 11,
    color: '#8db000',
    marginLeft: 4,
  },
  statsRow: {
    flexDirection: 'row',
    marginBottom: 24,
    gap: 16,
  },
  statBox: {
    flex: 1,
    backgroundColor: '#f8f9f3',
    borderRadius: 16,
    padding: 16,
  },
  statValue: {
    fontFamily: 'Oswald_700Bold',
    fontSize: 24,
    color: ink,
    marginBottom: 2,
  },
  statLabel: {
    fontFamily: 'RobotoMono_500Medium',
    fontSize: 10,
    color: muted,
    letterSpacing: 0.5,
  },
  actionBtn: {
    backgroundColor: ink,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    borderRadius: 100,
  },
  actionBtnText: {
    fontFamily: 'Oswald_700Bold',
    fontSize: 16,
    color: paper,
    letterSpacing: 0.5,
  },
});
