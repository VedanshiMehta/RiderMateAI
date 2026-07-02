import { useState, useCallback, useRef, useEffect } from "react";
import { Accelerometer } from "expo-sensors";

export type TimelineEvent = {
  time: string;
  label: string;
  color: "green" | "orange" | "red";
};

export function useFatigueAI() {
  const [alertnessScore, setAlertnessScore] = useState(100);
  const [yawnCount, setYawnCount] = useState(0);
  const [isMicroSleeping, setIsMicroSleeping] = useState(false);
  const [isMoving, setIsMoving] = useState(true);
  const [rideDurationSec, setRideDurationSec] = useState(0);
  const [timelineEvents, setTimelineEvents] = useState<TimelineEvent[]>([]);
  const [isRideActive, setIsRideActive] = useState(false);

  // Track if we've fired specific one-off events
  const hasLoggedFirstYawn = useRef(false);
  const hasLoggedDrowsiness = useRef(false);
  const hasLoggedMicrosleep = useRef(false);
  
  const lastYawnTime = useRef(0);
  const eyesClosedSince = useRef<number | null>(null);
  const lastAccel = useRef({ x: 0, y: 0, z: 0 });

  const startRide = useCallback(() => {
    setIsRideActive(true);
    const getTimeStr = () => new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });
    setTimelineEvents([{ time: getTimeStr(), label: "Ride started · fresh", color: "green" }]);
  }, []);

  const handleFaceDetected = useCallback((leftEyeOpen: number, rightEyeOpen: number, isSmiling: number) => {
    if (!isRideActive) return;

    const now = Date.now();
    const getTimeStr = () => new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });
    
    // 1. Detect Eye Closure (Micro-sleep)
    const avgEyeOpen = (leftEyeOpen + rightEyeOpen) / 2;
    if (avgEyeOpen < 0.2) {
      if (!eyesClosedSince.current) {
        eyesClosedSince.current = now;
      } else if (now - eyesClosedSince.current > 1000 && !isMicroSleeping) {
        // Eyes closed for > 1 second
        setIsMicroSleeping(true);
        setAlertnessScore(prev => Math.max(0, prev - 15));
        
        if (!hasLoggedMicrosleep.current) {
          setTimelineEvents(prev => [...prev, { time: getTimeStr(), label: "Eyes closed > 1s · ALERT", color: "red" }]);
          hasLoggedMicrosleep.current = true;
        }
      }
    } else {
      eyesClosedSince.current = null;
      if (isMicroSleeping) {
        setIsMicroSleeping(false);
      }
    }

    // 2. Detect Yawning (Using Smiling Probability as proxy or you can calculate MAR from contours)
    if (isSmiling > 0.8 && now - lastYawnTime.current > 5000) {
      setYawnCount(prev => {
        if (prev === 0 && !hasLoggedFirstYawn.current) {
          setTimelineEvents(events => [...events, { time: getTimeStr(), label: "First yawn detected", color: "green" }]);
          hasLoggedFirstYawn.current = true;
        }
        return prev + 1;
      });
      lastYawnTime.current = now;
      setAlertnessScore(prev => {
        const newScore = Math.max(0, prev - 5);
        if (newScore < 70 && !hasLoggedDrowsiness.current) {
          setTimelineEvents(events => [...events, { time: getTimeStr(), label: "Drowsiness threshold reached", color: "orange" }]);
          hasLoggedDrowsiness.current = true;
        }
        return newScore;
      });
    }
  }, [isMicroSleeping]);

  // Motion Sensor (Accelerometer)
  useEffect(() => {
    Accelerometer.setUpdateInterval(1000);
    const subscription = Accelerometer.addListener(data => {
      const deltaX = Math.abs(data.x - lastAccel.current.x);
      const deltaY = Math.abs(data.y - lastAccel.current.y);
      const deltaZ = Math.abs(data.z - lastAccel.current.z);
      
      const totalMovement = deltaX + deltaY + deltaZ;
      if (totalMovement > 0.5) {
        setIsMoving(true);
      } else {
        setIsMoving(false);
      }
      lastAccel.current = data;
    });
    return () => subscription.remove();
  }, []);

  // Simulation Timer for ride duration and initial event
  useEffect(() => {
    if (!isRideActive) return;

    const interval = setInterval(() => {
      setRideDurationSec(prev => prev + 1);
      
      // Natural drop in alertness over time
      setAlertnessScore(prev => {
        const newScore = prev > 70 ? prev - 0.05 : prev; // very slow decay for realism
        if (newScore < 70 && !hasLoggedDrowsiness.current) {
          const getTimeStr = () => new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });
          setTimelineEvents(events => [...events, { time: getTimeStr(), label: "Drowsiness threshold reached", color: "orange" }]);
          hasLoggedDrowsiness.current = true;
        }
        return newScore;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [isRideActive]);

  const eyeClosureRate = Math.max(0, 100 - alertnessScore).toFixed(0);

  return {
    alertnessScore,
    yawnCount,
    isMicroSleeping,
    isMoving,
    rideDurationSec,
    handleFaceDetected,
    timelineEvents,
    eyeClosureRate,
    isRideActive,
    startRide
  };
}
