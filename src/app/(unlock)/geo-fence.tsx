import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, Pressable, ActivityIndicator, Alert } from 'react-native';
import MapView, { Marker, Circle, PROVIDER_DEFAULT } from 'react-native-maps';
import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { useAuth } from '../../context/AuthContext';
import { useUser } from '../../context/UserContext';
import { getFirestore, doc, onSnapshot } from '@react-native-firebase/firestore';
import { updateGeofence, logActivity } from '../../services/userService';
import * as Location from 'expo-location';

const primaryGreen = "#00a859";
const neonGreen = "#8db000";
const ink = "#111923";
const paper = "#ffffff";
const muted = "#65707d";
const dangerRed = "#ef5350";

export default function GeoFenceScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  
  // Default to somewhere if location fails
  const [center, setCenter] = useState({ latitude: 19.107, longitude: 72.827 });
  const [radius, setRadius] = useState(500); // 500 meters default
  const [isArmed, setIsArmed] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);

  // 1. Fetch User's Initial Phone Location
  useEffect(() => {
    (async () => {
      let { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') return;

      const loc = await Location.getCurrentPositionAsync({});
      setCenter({
        latitude: loc.coords.latitude,
        longitude: loc.coords.longitude,
      });
    })();
  }, []);

  // 2. Fetch existing geofence from Firestore
  useEffect(() => {
    if (!user) return;
    const db = getFirestore();
    const unsubscribe = onSnapshot(doc(db, "users", user.uid), (docSnap) => {
      const data = docSnap.data();
      if (data && data.geofence) {
        setCenter({ latitude: data.geofence.latitude, longitude: data.geofence.longitude });
        setRadius(data.geofence.radius);
        setIsArmed(data.geofence.isArmed);
      }
    });
    return () => unsubscribe();
  }, [user]);

  const handleSaveAndArm = async () => {
    if (!user || isProcessing) return;
    setIsProcessing(true);

    try {
      const newArmedState = !isArmed;
      
      // Update Firestore
      await updateGeofence(user.uid, {
        latitude: center.latitude,
        longitude: center.longitude,
        radius: radius,
        isArmed: newArmedState,
      });

      // Log activity
      await logActivity(user.uid, {
        type: "geofence",
        title: newArmedState ? "Geo-Fence Armed" : "Geo-Fence Disarmed",
        subtitle: newArmedState ? `${radius}m radius active` : "Boundary disabled",
        iconProvider: "MaterialCommunityIcons",
        iconName: newArmedState ? "shield-check-outline" : "shield-off-outline",
        iconColor: newArmedState ? primaryGreen : muted,
        bgColor: newArmedState ? "#e8ede6" : "#f4f3ef",
        rotation: "0deg",
      });

      Alert.alert(
        "Success", 
        newArmedState ? "Geo-fence armed. You will be notified if your bike leaves this area." : "Geo-fence disarmed."
      );
    } catch (error) {
      console.error("Failed to save geofence:", error);
      Alert.alert("Error", "Could not update geo-fence.");
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <View style={styles.container}>
      {/* Map View */}
      <MapView
        provider={PROVIDER_DEFAULT}
        style={StyleSheet.absoluteFill}
        region={{
          latitude: center.latitude,
          longitude: center.longitude,
          latitudeDelta: 0.02,
          longitudeDelta: 0.02,
        }}
        onRegionChangeComplete={(region) => {
          setCenter({ latitude: region.latitude, longitude: region.longitude });
        }}
      >
        <Circle
          center={center}
          radius={radius}
          fillColor={isArmed ? "rgba(141, 176, 0, 0.15)" : "rgba(141, 176, 0, 0.1)"}
          strokeColor={isArmed ? neonGreen : neonGreen}
          strokeWidth={2}
        />
      </MapView>

      {/* Center Pin Indicator (Overlaid on Map) */}
      <View style={styles.centerPinContainer} pointerEvents="none">
        <MaterialCommunityIcons name="map-marker" size={40} color={neonGreen} />
      </View>

      {/* Floating Header */}
      <LinearGradient
        colors={['rgba(255,255,255,1)', 'rgba(255,255,255,0)']}
        style={[styles.headerGradient, { paddingTop: insets.top + 10 }]}
      >
        <Pressable style={styles.backBtn} onPress={() => router.back()}>
          <Feather name="arrow-left" size={20} color={ink} />
        </Pressable>
        <Text style={styles.headerTitle}>GEO-FENCE</Text>
        <View style={{ width: 44 }} />
      </LinearGradient>

      {/* Bottom Controls Card */}
      <View style={[styles.bottomCard, { paddingBottom: insets.bottom + 20 }]}>
        <View style={styles.cardHeader}>
          <Text style={styles.cardTitle}>Set Boundary</Text>
          <Text style={styles.cardSubtitle}>Drag the map to place the center pin.</Text>
        </View>

        <Text style={styles.radiusLabel}>RADIUS: {radius} METERS</Text>
        <View style={styles.radiusControls}>
          {[100, 500, 1000, 5000].map((r) => (
            <Pressable
              key={r}
              style={[styles.radiusBtn, radius === r && styles.radiusBtnActive]}
              onPress={() => setRadius(r)}
            >
              <Text style={[styles.radiusBtnText, radius === r && styles.radiusBtnTextActive]}>
                {r >= 1000 ? `${r/1000}km` : `${r}m`}
              </Text>
            </Pressable>
          ))}
        </View>

        <Pressable 
          style={[styles.actionBtn, isArmed && { backgroundColor: dangerRed }]} 
          onPress={handleSaveAndArm}
        >
          {isProcessing ? (
            <ActivityIndicator color={ink} />
          ) : (
            <Text style={[styles.actionBtnText, isArmed && { color: paper }]}>
              {isArmed ? "DISARM GEO-FENCE" : "ARM GEO-FENCE"}
            </Text>
          )}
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
  centerPinContainer: {
    position: 'absolute',
    top: '50%',
    left: '50%',
    marginLeft: -20, // half of icon size
    marginTop: -40, // full icon size (points to bottom)
    zIndex: 5,
  },
  bottomCard: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: paper,
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    padding: 24,
    shadowColor: ink,
    shadowOffset: { width: 0, height: -8 },
    shadowOpacity: 0.1,
    shadowRadius: 24,
    elevation: 10,
  },
  cardHeader: {
    marginBottom: 24,
  },
  cardTitle: {
    fontFamily: 'Oswald_700Bold',
    fontSize: 22,
    color: ink,
    marginBottom: 4,
  },
  cardSubtitle: {
    fontFamily: 'Inter_400Regular',
    fontSize: 14,
    color: muted,
  },
  radiusLabel: {
    fontFamily: 'RobotoMono_500Medium',
    fontSize: 11,
    color: muted,
    letterSpacing: 1,
    marginBottom: 12,
  },
  radiusControls: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 32,
  },
  radiusBtn: {
    flex: 1,
    paddingVertical: 12,
    backgroundColor: '#f4f3ef',
    borderRadius: 8,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'transparent',
  },
  radiusBtnActive: {
    backgroundColor: '#f7faf3',
    borderColor: 'rgba(141, 176, 0, 0.4)',
  },
  radiusBtnText: {
    fontFamily: 'Oswald_700Bold',
    fontSize: 14,
    color: muted,
  },
  radiusBtnTextActive: {
    color: neonGreen,
  },
  actionBtn: {
    backgroundColor: neonGreen,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 18,
    borderRadius: 16,
  },
  actionBtnText: {
    fontFamily: 'Oswald_700Bold',
    fontSize: 16,
    color: ink,
    letterSpacing: 0.5,
  },
});
