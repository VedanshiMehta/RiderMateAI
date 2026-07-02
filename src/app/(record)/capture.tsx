import React, { useRef, useState, useEffect } from 'react';
import { View, Text, StyleSheet, Pressable, ActivityIndicator, Alert } from 'react-native';
import { Camera, useCameraDevice, useCameraPermission, useMicrophonePermission, useVideoOutput, CommonResolutions } from 'react-native-vision-camera';
import * as Location from 'expo-location';
import { Accelerometer, Gyroscope } from 'expo-sensors';
import { Feather, Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const primaryGreen = "#00a859";
const neonGreen = "#8db000";
const ink = "#111923";
const paper = "#ffffff";
const dangerRed = "#ef5350";

export default function CaptureScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  
  // Camera Hooks
  const device = useCameraDevice('back');
  const { hasPermission: hasCameraPermission, requestPermission: requestCameraPermission } = useCameraPermission();
  const { hasPermission: hasMicPermission, requestPermission: requestMicPermission } = useMicrophonePermission();
  const camera = useRef<Camera>(null);
  const recorder = useRef<any>(null);

  const videoOutput = useVideoOutput({
    enableAudio: false,
  });

  // Recording State
  const [isCameraReady, setIsCameraReady] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [recordingDuration, setRecordingDuration] = useState(0);
  const durationTimer = useRef<NodeJS.Timeout | null>(null);

  // Sensor Data
  const sensorLogRef = useRef<any[]>([]);
  const locationSub = useRef<Location.LocationSubscription | null>(null);
  const accelSub = useRef<any>(null);
  const gyroSub = useRef<any>(null);

  // Current readings
  const currentSpeed = useRef(0);
  const currentAccel = useRef({ x: 0, y: 0, z: 0 });
  const currentGyro = useRef({ x: 0, y: 0, z: 0 });

  useEffect(() => {
    let mounted = true;
    (async () => {
      if (!hasCameraPermission) await requestCameraPermission();
      if (!hasMicPermission) await requestMicPermission();
      
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted' && mounted) {
        console.warn('Location permission is required for telemetry.');
      }
    })();
    
    // Cleanup on unmount
    return () => { 
      mounted = false; 
      if (durationTimer.current) clearInterval(durationTimer.current);
      if (locationSub.current) locationSub.current.remove();
      if (accelSub.current) accelSub.current.remove();
      if (gyroSub.current) gyroSub.current.remove();
    };
  }, []);

  const startTelemetry = async () => {
    // Reset refs
    currentSpeed.current = 0;
    currentAccel.current = { x: 0, y: 0, z: 0 };
    currentGyro.current = { x: 0, y: 0, z: 0 };

    let prevSpeedMs = 0;
    let prevGpsTime = Date.now();
    let lastEventTime = 0;

    // Helper to save Near-Miss Event
    const triggerNearMiss = async (type: 'Hard Brake' | 'Swerve', value: string, lat: number, lng: number) => {
      const now = Date.now();
      // Debounce events (don't trigger multiple times per second)
      if (now - lastEventTime < 3000) return;
      lastEventTime = now;

      console.log(`⚠️ NEAR MISS DETECTED: ${type} (${value})`);
      
      const newEvent = {
        id: `nm_${now}`,
        type,
        lat,
        lng,
        speed: Math.round(currentSpeed.current),
        time: new Date().toISOString(),
        desc: type === 'Hard Brake' ? `Braked hard from ${Math.round(currentSpeed.current)} km/h` : `Swerved sharply (${value})`,
      };

      try {
        const AsyncStorage = require('@react-native-async-storage/async-storage').default;
        const existing = await AsyncStorage.getItem('@near_misses');
        const events = existing ? JSON.parse(existing) : [];
        events.unshift(newEvent);
        await AsyncStorage.setItem('@near_misses', JSON.stringify(events));
      } catch (e) {
        console.error("Failed to save near miss:", e);
      }
    };

    // Start Location
    locationSub.current = await Location.watchPositionAsync({
      accuracy: Location.Accuracy.BestForNavigation,
      timeInterval: 500, // Faster updates for acceleration math
      distanceInterval: 0
    }, (loc) => {
      const currentSpeedMs = loc.coords.speed || 0;
      currentSpeed.current = currentSpeedMs * 3.6; // km/h
      
      const now = Date.now();
      const dt = (now - prevGpsTime) / 1000;
      
      if (dt > 0) {
        const acceleration = (currentSpeedMs - prevSpeedMs) / dt; // m/s^2
        // Hard Brake: deceleration worse than -4.5 m/s^2 (approx 0.45g)
        if (acceleration < -4.5) {
          triggerNearMiss('Hard Brake', `${acceleration.toFixed(1)} m/s²`, loc.coords.latitude, loc.coords.longitude);
        }
      }
      
      prevSpeedMs = currentSpeedMs;
      prevGpsTime = now;
    });

    // Start IMU
    Accelerometer.setUpdateInterval(100);
    accelSub.current = Accelerometer.addListener(data => { currentAccel.current = data; });

    let lastLoc = { lat: 19.065, lng: 72.836 }; // Fallback location
    Gyroscope.setUpdateInterval(100);
    gyroSub.current = Gyroscope.addListener(data => { 
      currentGyro.current = data; 
      
      // Calculate angular velocity magnitude (rad/s)
      const gyroMag = Math.sqrt(data.x*data.x + data.y*data.y + data.z*data.z);
      
      // Swerve: Rapid rotation > 1.2 rad/s (approx 68 deg/s)
      if (gyroMag > 1.2) {
        // Find last known location
        Location.getLastKnownPositionAsync().then(loc => {
          if (loc) lastLoc = { lat: loc.coords.latitude, lng: loc.coords.longitude };
          triggerNearMiss('Swerve', `${gyroMag.toFixed(1)} rad/s`, lastLoc.lat, lastLoc.lng);
        });
      }
    });
  };

  const stopTelemetry = () => {
    if (locationSub.current) locationSub.current.remove();
    if (accelSub.current) accelSub.current.remove();
    if (gyroSub.current) gyroSub.current.remove();
  };

  const isEmulatorRef = useRef(false);

  const startRecording = async () => {
    console.log('[Capture] --- START RIDE PRESSED ---');
    if (!device) {
      console.error('[Capture] Error: No device found');
      Alert.alert("Camera Error", "No camera device found on your phone.");
      return;
    }
    if (!camera.current) {
      console.error('[Capture] Error: Camera ref is null');
      Alert.alert("Camera Error", "The camera hasn't finished loading yet.");
      return;
    }

    console.log('[Capture] Camera is ready. Starting UI and Telemetry...');
    // Immediate UI feedback
    setIsRecording(true);
    isEmulatorRef.current = false;

    // Reset state
    sensorLogRef.current = [];
    setRecordingDuration(0);
    
    // Start telemetry without blocking or crashing if GPS is off
    try {
      await startTelemetry();
      console.log('[Capture] Telemetry started successfully');
    } catch (err) {
      console.warn("[Capture] Telemetry failed to start:", err);
    }

    // Start timer for UI and logging
    let localTime = 0;
    durationTimer.current = setInterval(() => {
      localTime++;
      setRecordingDuration(localTime);
      
      // Log sensor frame
      sensorLogRef.current.push({
        timestamp: localTime,
        speed: currentSpeed.current,
        accel: currentAccel.current,
        gyro: currentGyro.current
      });
    }, 1000);

    try {
      console.log('[Capture] Calling videoOutput.createRecorder()...');
      recorder.current = await videoOutput.createRecorder({});
      console.log('[Capture] Recorder created. Calling startRecording()...');
      
      await recorder.current.startRecording(
        (filePath: string) => {
          console.log('[Capture] SUCCESS! Video saved to cache:', filePath);
          // Use setTimeout to ensure router.push happens safely outside the native callback thread
          setTimeout(() => {
            console.log('[Capture] Navigating to Highlights screen...');
            router.push({
              pathname: '/(record)/record',
              params: { 
                videoPath: filePath,
                sensorLog: JSON.stringify(sensorLogRef.current)
              }
            });
          }, 100);
        },
        (error: Error) => {
          console.error('[Capture] Native Recording Error Callback:', error);
          if (error.message.includes('ERROR_NO_VALID_DATA')) {
            console.log('[Capture] Emulator detected in callback.');
          } else {
            Alert.alert("Recording Error", error.message);
          }
          setIsRecording(false);
        }
      );
      console.log('[Capture] startRecording() Native Call sent to background');
    } catch (e: any) {
      console.error('[Capture] CRASH in startRecording Try/Catch:', e);
      if (e.message && e.message.includes('ERROR_NO_VALID_DATA')) {
         console.log('[Capture] Emulator detected on Start!');
         isEmulatorRef.current = true;
         Alert.alert("Emulator Detected", "Android Emulators do not support hardware video encoding. We will simulate the recording instead!");
      } else {
         Alert.alert("Error starting recorder", e.message);
         setIsRecording(false);
      }
    }
  };

  const stopRecording = async () => {
    console.log('[Capture] --- STOP RIDE PRESSED ---');
    if (!isRecording) {
      console.warn('[Capture] stopRecording ignored: isRecording is already false');
      return;
    }
    
    // Prevent stopping too quickly (Android requires a few frames to generate a valid MP4)
    if (recordingDuration < 2) {
       console.log('[Capture] Prevented fast stop. Duration:', recordingDuration);
       Alert.alert("Hold on", "Please record for at least 2 seconds before stopping.");
       return;
    }

    console.log('[Capture] Stopping UI and Telemetry...');
    setIsRecording(false);
    
    // Stop timers and telemetry
    if (durationTimer.current) clearInterval(durationTimer.current);
    stopTelemetry();

    if (isEmulatorRef.current) {
      console.log('[Capture] Bypassing recorder stop (Emulator Mode). Navigating to highlights...');
      setTimeout(() => {
        router.push({
          pathname: '/(record)/record',
          params: { 
            videoPath: '',
            sensorLog: JSON.stringify(sensorLogRef.current)
          }
        });
      }, 100);
      return;
    }
    
    if (!recorder.current) {
      console.warn('[Capture] stopRecording ignored: recorder.current is null');
      return;
    }
    
    // Tell recorder to stop
    console.log('[Capture] Calling recorder.stopRecording()...');
    try {
      await recorder.current.stopRecording();
      console.log('[Capture] Stop command successfully sent to native module.');
    } catch (e) {
      console.error('[Capture] CRASH calling stopRecording:', e);
    }
  };

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60).toString().padStart(2, '0');
    const s = (seconds % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  };

  if (!hasCameraPermission || !device) {
    return (
      <View style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
        <ActivityIndicator size="large" color={neonGreen} />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Camera
        ref={camera}
        style={StyleSheet.absoluteFill}
        device={device}
        isActive={true}
        videoOutput={videoOutput}
      />
      
      {/* UI Overlay */}
      <View style={[styles.overlay, { paddingTop: insets.top + 20, paddingBottom: insets.bottom + 40, position: 'absolute', top: 0, bottom: 0, left: 0, right: 0 }]}>
        
        {/* Header */}
        <View style={styles.header}>
          <Pressable style={styles.iconBtn} onPress={() => router.back()}>
            <Feather name="x" size={24} color={paper} />
          </Pressable>
          
          {isRecording && (
            <View style={styles.recordingBadge}>
              <View style={styles.redDot} />
              <Text style={styles.recordingTime}>{formatTime(recordingDuration)}</Text>
            </View>
          )}

          <View style={{ width: 44 }} />
        </View>

        {/* Telemetry Preview (Optional, for coolness) */}
        {isRecording && (
          <View style={styles.telemetryOverlay}>
            <Text style={styles.speedText}>{Math.round(currentSpeed.current)}</Text>
            <Text style={styles.speedLabel}>KM/H</Text>
          </View>
        )}

        {/* Controls */}
        {/* Controls */}
        <View style={styles.controls}>
          <Pressable 
            style={[styles.recordBtn, isRecording && styles.recordBtnActive]} 
            onPress={isRecording ? stopRecording : startRecording}
          >
            <View style={[styles.recordBtnInner, isRecording && styles.recordBtnInnerActive]} />
          </Pressable>
          <Text style={styles.recordText}>
            {isRecording ? "TAP TO STOP" : "START RIDE"}
          </Text>
        </View>

      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  overlay: {
    flex: 1,
    justifyContent: 'space-between',
    paddingHorizontal: 20,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  iconBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(0,0,0,0.5)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  recordingBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.6)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },
  redDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: dangerRed,
    marginRight: 8,
  },
  recordingTime: {
    fontFamily: 'RobotoMono_500Medium',
    color: paper,
    fontSize: 14,
  },
  telemetryOverlay: {
    position: 'absolute',
    top: '40%',
    right: 20,
    alignItems: 'flex-end',
  },
  speedText: {
    fontFamily: 'Oswald_700Bold',
    fontSize: 48,
    color: paper,
    textShadowColor: 'rgba(0,0,0,0.5)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 4,
  },
  speedLabel: {
    fontFamily: 'RobotoMono_500Medium',
    fontSize: 12,
    color: neonGreen,
    letterSpacing: 2,
  },
  controls: {
    alignItems: 'center',
  },
  recordBtn: {
    width: 80,
    height: 80,
    borderRadius: 40,
    borderWidth: 4,
    borderColor: paper,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  recordBtnActive: {
    borderColor: dangerRed,
  },
  recordBtnInner: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: neonGreen,
  },
  recordBtnInnerActive: {
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: dangerRed,
  },
  recordText: {
    fontFamily: 'Oswald_700Bold',
    fontSize: 14,
    color: paper,
    letterSpacing: 1,
    textShadowColor: 'rgba(0,0,0,0.8)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
});
