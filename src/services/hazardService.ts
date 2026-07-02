import { getFirestore, collection, addDoc, onSnapshot, serverTimestamp, query, orderBy } from "@react-native-firebase/firestore";

export type HazardType = "Pothole" | "Water-logging" | "Gravel patch" | "Accident zone";

export interface Hazard {
  id: string;
  type: HazardType;
  latitude: number;
  longitude: number;
  reportedBy: string;
  reportsCount: number;
  createdAt: any;
  locationName?: string;
  description?: string;
}

export const hazardTypeInfo: Record<HazardType, { color: string, bgColor: string, icon: string, iconType: string }> = {
  "Pothole": { color: "#ff3b3b", bgColor: "rgba(255, 59, 59, 0.12)", icon: "alert-triangle", iconType: "feather" },
  "Water-logging": { color: "#e67700", bgColor: "rgba(230, 119, 0, 0.12)", icon: "water-logging", iconType: "custom" },
  "Gravel patch": { color: "#e67700", bgColor: "rgba(230, 119, 0, 0.12)", icon: "barricade", iconType: "custom" },
  "Accident zone": { color: "#a2b400", bgColor: "rgba(199, 223, 0, 0.15)", icon: "location-outline", iconType: "ionicons" },
};

export const subscribeToHazards = (callback: (hazards: Hazard[]) => void) => {
  const db = getFirestore();
  const hazardsRef = collection(db, "hazards");
  const q = query(hazardsRef, orderBy("createdAt", "desc"));
  
  return onSnapshot(q, (snapshot) => {
    const hazards: Hazard[] = [];
    snapshot.forEach((doc) => {
      hazards.push({ id: doc.id, ...doc.data() } as Hazard);
    });
    callback(hazards);
  });
};

export const reportHazard = async (
  type: HazardType, 
  latitude: number, 
  longitude: number, 
  reportedBy: string = "Anonymous",
  locationName?: string,
  description?: string
) => {
  const db = getFirestore();
  const hazardsRef = collection(db, "hazards");
  
  await addDoc(hazardsRef, {
    type,
    latitude,
    longitude,
    reportedBy,
    reportsCount: 1,
    locationName: locationName || "Unknown road segment",
    description: description || "",
    createdAt: serverTimestamp(),
  });
};
