// This file contains the master list of all 40 possible achievements in the RiderMate AI ecosystem.
// Achievements are unlocked during rides based on Telemetry (Accelerometer, GPS, Gyro, Altimeter).

export type AchievementCategory = "Safety & Commuting" | "Touring & Endurance" | "Sport & Performance" | "Adventure & Terrain";
export type IconFamily = "Feather" | "MaterialCommunityIcons" | "Ionicons";

export interface MasterAchievement {
  id: string;
  label: string;
  description: string;
  icon: string;
  iconFamily: IconFamily;
  category: AchievementCategory;
  sensor: "Accelerometer" | "GPS" | "Gyroscope" | "Altimeter";
}

export const MASTER_ACHIEVEMENTS: MasterAchievement[] = [
  // Safety & Commuting (Accelerometer / GPS)
  { id: "smooth-ride", label: "Smooth Ride", description: "Maintain a steady speed with zero harsh braking events.", icon: "award", iconFamily: "Feather", category: "Safety & Commuting", sensor: "Accelerometer" },
  { id: "safety-plus", label: "Safety+", description: "Keep the bike upright and stable in heavy traffic.", icon: "shield", iconFamily: "Feather", category: "Safety & Commuting", sensor: "Gyroscope" },
  { id: "early-bird", label: "Early Bird", description: "Complete a commute before 6:00 AM.", icon: "sunrise", iconFamily: "Feather", category: "Safety & Commuting", sensor: "GPS" },
  
  // Touring & Endurance (GPS)
  { id: "marathon", label: "Marathon", description: "Ride over 100km in a single continuous trip.", icon: "map", iconFamily: "Feather", category: "Touring & Endurance", sensor: "GPS" },
  { id: "iron-butt", label: "Iron Butt", description: "Ride for 5 hours continuously.", icon: "clock", iconFamily: "Feather", category: "Touring & Endurance", sensor: "GPS" },
  { id: "night-rider", label: "Night Rider", description: "Complete a 50km ride after midnight.", icon: "moon", iconFamily: "Feather", category: "Touring & Endurance", sensor: "GPS" },

  // Sport & Performance (Gyroscope / Accelerometer)
  { id: "lean-machine", label: "Lean Machine", description: "Hit a 40-degree lean angle in a corner.", icon: "rotate-cw", iconFamily: "Feather", category: "Sport & Performance", sensor: "Gyroscope" },
  { id: "speed-demon", label: "Speed Demon", description: "Reach track-level speeds safely on a closed circuit.", icon: "zap", iconFamily: "Feather", category: "Sport & Performance", sensor: "GPS" },
  { id: "launch-control", label: "Launch King", description: "Achieve maximum safe G-force off the line.", icon: "rocket", iconFamily: "Ionicons", category: "Sport & Performance", sensor: "Accelerometer" },

  // Adventure & Terrain (Altimeter / Accelerometer)
  { id: "hill-king", label: "Hill King", description: "Climb over 1000m of elevation in a single ride.", icon: "bike", iconFamily: "MaterialCommunityIcons", category: "Adventure & Terrain", sensor: "Altimeter" },
  { id: "off-roader", label: "Off-Roader", description: "Ride on rough terrain for over 10km.", icon: "target", iconFamily: "Feather", category: "Adventure & Terrain", sensor: "Accelerometer" },
  { id: "mud-diver", label: "Mud Diver", description: "Detect deep mud traction loss and recovery.", icon: "water", iconFamily: "Ionicons", category: "Adventure & Terrain", sensor: "Gyroscope" },
];

export const TOTAL_ACHIEVEMENTS_COUNT = 40; // Total planned achievements in the app
