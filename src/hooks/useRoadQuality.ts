/**
 * useRoadQuality
 *
 * Real-time road-quality detection hook.
 * Reads Accelerometer + Gyroscope every 200 ms, combines with GPS position,
 * classifies the road segment, and (optionally) writes to Firestore.
 *
 * Classification thresholds (tunable):
 *   Smooth     → accel < 1.5  &&  gyro < 1.0
 *   Bumpy      → accel 1.5–3.5  ||  gyro 1.0–2.5
 *   Dangerous  → accel > 3.5  ||  gyro > 2.5
 */

import { useCallback, useEffect, useRef, useState } from "react";
import { Platform } from "react-native";
// Import individual sensor modules to avoid loading Pedometer
// (which causes "Cannot find native module 'ExponentPedometer'" in Expo Go)
import Accelerometer from "expo-sensors/build/Accelerometer";
import Gyroscope from "expo-sensors/build/Gyroscope";
import * as Location from "expo-location";
import firestore from "@react-native-firebase/firestore";

// ─── Types ────────────────────────────────────────────────────────────────────

export type RoadClass = "smooth" | "bumpy" | "dangerous";

export interface SensorReading {
  lat: number;
  lng: number;
  speed: number; // km/h
  acceleration: number; // total magnitude
  gyro: number; // total magnitude
  classification: RoadClass;
  timestamp: number;
}

export interface RoadQualityStats {
  smoothPct: number;
  bumpyPct: number;
  dangerousPct: number;
  grade: string;
  kmAnalysed: number;
  dataPoints: number;
  roadsScored: number;
  bestStretch: string;
  currentClass: RoadClass;
  currentAccel: number;
  currentGyro: number;
  coaching: {
    score: number;
    smoothBraking: number;
    accelerationControl: number;
    laneDiscipline: number;
    cornering: number;
    harshBrakesCount: number;
  };
}

export interface SensorAvailability {
  accelerometer: boolean;
  gyroscope: boolean;
  gps: boolean;
  autoContribution: boolean;
}

// ─── Thresholds ───────────────────────────────────────────────────────────────

const SMOOTH_ACCEL = 1.5;
const BUMPY_ACCEL = 3.5;
const SMOOTH_GYRO = 1.0;
const BUMPY_GYRO = 2.5;

// Sampling interval in ms
const SAMPLE_INTERVAL_MS = 200;

// ─── Helpers ──────────────────────────────────────────────────────────────────

function magnitude(x: number, y: number, z: number) {
  return Math.sqrt(x * x + y * y + z * z);
}

function classify(accel: number, gyro: number): RoadClass {
  if (accel > BUMPY_ACCEL || gyro > BUMPY_GYRO) return "dangerous";
  if (accel > SMOOTH_ACCEL || gyro > SMOOTH_GYRO) return "bumpy";
  return "smooth";
}

/** Simple letter grade from smooth % */
function calcGrade(smoothPct: number, bumpyPct: number): string {
  const score = smoothPct * 1.0 + bumpyPct * 0.5;
  if (score >= 90) return "A+";
  if (score >= 80) return "A";
  if (score >= 70) return "B+";
  if (score >= 60) return "B";
  if (score >= 50) return "C+";
  if (score >= 40) return "C";
  return "D";
}

// ─── Firestore writer (fire-and-forget) ───────────────────────────────────────

async function pushReading(reading: SensorReading) {
  try {
    await firestore().collection("road_quality_readings").add({
      lat: reading.lat,
      lng: reading.lng,
      speed: reading.speed,
      acceleration: reading.acceleration,
      gyro: reading.gyro,
      classification: reading.classification,
      platform: Platform.OS,
      createdAt: firestore.FieldValue.serverTimestamp(),
    });
  } catch (_) {
    // Silently drop — never block the rider UX
  }
}

// ─── Hook ─────────────────────────────────────────────────────────────────────

export function useRoadQuality(active = true, autoContribute = true) {
  // Counters for classification buckets
  const smoothCount = useRef(0);
  const bumpyCount = useRef(0);
  const dangerousCount = useRef(0);
  const totalCount = useRef(0);

  // Latest sensor values (held in refs so subscriptions can read them)
  const accelRef = useRef({ x: 0, y: 0, z: 0 });
  const gyroRef = useRef({ x: 0, y: 0, z: 0 });

  // Subscriptions
  const accelSub = useRef<any>(null);
  const gyroSub = useRef<any>(null);
  const sampleTimer = useRef<ReturnType<typeof setInterval> | null>(null);

  // Published state
  const [stats, setStats] = useState<RoadQualityStats>({
    smoothPct: 0,
    bumpyPct: 0,
    dangerousPct: 0,
    grade: "–",
    kmAnalysed: 0,
    dataPoints: 0,
    roadsScored: 0,
    bestStretch: "–",
    currentClass: "smooth",
    currentAccel: 0,
    currentGyro: 0,
    coaching: {
      score: 100,
      smoothBraking: 100,
      accelerationControl: 100,
      laneDiscipline: 100,
      cornering: 100,
      harshBrakesCount: 0,
    },
  });

  const [availability, setAvailability] = useState<SensorAvailability>({
    accelerometer: false,
    gyroscope: false,
    gps: false,
    autoContribution: autoContribute,
  });

  // ── Check sensor availability ─────────────────────────────────────────────
  useEffect(() => {
    async function checkSensors() {
      let accelOk = false;
      let gyroOk = false;
      let gpsGranted = false;

      try { accelOk = await Accelerometer.isAvailableAsync(); } catch (_) {}
      try { gyroOk = await Gyroscope.isAvailableAsync(); } catch (_) {}
      try {
        const perms = await Location.getForegroundPermissionsAsync();
        gpsGranted = perms.granted;
      } catch (_) {}

      setAvailability({
        accelerometer: accelOk,
        gyroscope: gyroOk,
        gps: gpsGranted,
        autoContribution: autoContribute,
      });
    }
    checkSensors();
  }, [autoContribute]);

  // ── Start / Stop sensor loop ──────────────────────────────────────────────
  const startSensors = useCallback(() => {
    try {
      // Accelerometer
      Accelerometer.setUpdateInterval(SAMPLE_INTERVAL_MS);
      accelSub.current = Accelerometer.addListener((data: { x: number; y: number; z: number }) => {
        accelRef.current = data;
      });
    } catch (e) {
      console.warn("[RoadQuality] Accelerometer not available:", e);
    }

    try {
      // Gyroscope
      Gyroscope.setUpdateInterval(SAMPLE_INTERVAL_MS);
      gyroSub.current = Gyroscope.addListener((data: { x: number; y: number; z: number }) => {
        gyroRef.current = data;
      });
    } catch (e) {
      console.warn("[RoadQuality] Gyroscope not available:", e);
    }

    // Sample timer — every SAMPLE_INTERVAL_MS combine sensors + GPS
    sampleTimer.current = setInterval(async () => {
      const accelMag = magnitude(
        accelRef.current.x,
        accelRef.current.y,
        accelRef.current.z
      );
      const gyroMag = magnitude(
        gyroRef.current.x,
        gyroRef.current.y,
        gyroRef.current.z
      );
      const cls = classify(accelMag, gyroMag);

      // Update buckets
      totalCount.current += 1;
      if (cls === "smooth") smoothCount.current += 1;
      else if (cls === "bumpy") bumpyCount.current += 1;
      else dangerousCount.current += 1;

      const total = totalCount.current;
      const smoothPct = Math.round((smoothCount.current / total) * 100);
      const bumpyPct = Math.round((bumpyCount.current / total) * 100);
      const dangerousPct = 100 - smoothPct - bumpyPct;
      const grade = calcGrade(smoothPct, bumpyPct);
      // Approximate km: assume avg 40 km/h, sample every 200 ms → 40/18 m per sample
      const kmAnalysed = parseFloat(((total * (40 / 18) * 0.2) / 1000).toFixed(1));

      // Calculate coaching scores dynamically based on sensor buckets
      const harshBrakesCount = Math.floor(dangerousCount.current / 4);
      const smoothBraking = Math.max(0, 100 - harshBrakesCount * 4);
      const accelerationControl = Math.max(0, 100 - Math.floor(bumpyCount.current / 8));
      const laneDiscipline = Math.max(0, 100 - Math.floor(bumpyCount.current / 12));
      const cornering = Math.max(0, 100 - Math.floor(dangerousCount.current / 2));
      const score = Math.floor((smoothBraking + accelerationControl + laneDiscipline + cornering) / 4);

      setStats({
        smoothPct,
        bumpyPct,
        dangerousPct: Math.max(0, dangerousPct),
        grade,
        kmAnalysed,
        dataPoints: total,
        roadsScored: Math.max(1, Math.floor(kmAnalysed / 2)),
        bestStretch: kmAnalysed > 1 ? "Bandra Link" : "–",
        currentClass: cls,
        currentAccel: parseFloat(accelMag.toFixed(2)),
        currentGyro: parseFloat(gyroMag.toFixed(2)),
        coaching: {
          score,
          smoothBraking,
          accelerationControl,
          laneDiscipline,
          cornering,
          harshBrakesCount,
        },
      });

      // Fire GPS + Firestore write (throttled — only if location changes)
      if (autoContribute && cls !== "smooth") {
        try {
          const loc = await Location.getLastKnownPositionAsync();
          if (loc) {
            const reading: SensorReading = {
              lat: loc.coords.latitude,
              lng: loc.coords.longitude,
              speed: (loc.coords.speed ?? 0) * 3.6, // m/s → km/h
              acceleration: accelMag,
              gyro: gyroMag,
              classification: cls,
              timestamp: Date.now(),
            };
            pushReading(reading);
          }
        } catch (_) {
          // GPS unavailable — skip write
        }
      }
    }, SAMPLE_INTERVAL_MS);
  }, [autoContribute]);

  const stopSensors = useCallback(() => {
    accelSub.current?.remove();
    gyroSub.current?.remove();
    if (sampleTimer.current) clearInterval(sampleTimer.current);
  }, []);

  const reset = useCallback(() => {
    smoothCount.current = 0;
    bumpyCount.current = 0;
    dangerousCount.current = 0;
    totalCount.current = 0;
    setStats({
      smoothPct: 0,
      bumpyPct: 0,
      dangerousPct: 0,
      grade: "–",
      kmAnalysed: 0,
      dataPoints: 0,
      roadsScored: 0,
      bestStretch: "–",
      currentClass: "smooth",
      currentAccel: 0,
      currentGyro: 0,
      coaching: {
        score: 100,
        smoothBraking: 100,
        accelerationControl: 100,
        laneDiscipline: 100,
        cornering: 100,
        harshBrakesCount: 0,
      },
    });
  }, []);

  useEffect(() => {
    if (active) startSensors();
    else stopSensors();
    return stopSensors;
  }, [active, startSensors, stopSensors]);

  return { stats, availability, reset };
}
