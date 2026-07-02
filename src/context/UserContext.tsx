import React, { createContext, useContext, useEffect, useState } from 'react';
import { useAuth } from './AuthContext';
import { getFirestore, doc, onSnapshot } from '@react-native-firebase/firestore';

export type UserProfile = {
  userName: string;
  phoneNumber: string;
  avatarInitials: string;
  avatarBackgroundColor: string;
  avatarTextColor: string;
  avatarUri: string;
  isIgnitionLocked?: boolean;
  isImmobilised?: boolean;
  totalKm?: number;
  totalRides?: number;
  avgScore?: number;
  achievements?: { id: string; label: string; icon: string; iconFamily: "Feather" | "MaterialCommunityIcons"; earned: boolean }[];
};

type UserContextType = {
  profile: UserProfile | null;
  loadingProfile: boolean;
};

const UserContext = createContext<UserContextType | null>(null);

export const useUser = () => {
  const context = useContext(UserContext);
  if (!context) {
    throw new Error('useUser must be used within a UserProvider');
  }
  return context;
};

// Start with empty achievements to test disabled UI state
const defaultAchievements: any[] = [];

export const UserProvider = ({ children }: { children: React.ReactNode }) => {
  const { user } = useAuth();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loadingProfile, setLoadingProfile] = useState(true);

  useEffect(() => {
    if (!user) {
      setProfile(null);
      setLoadingProfile(false);
      return;
    }

    const db = getFirestore();
    const userDocRef = doc(db, 'users', user.uid);

    // Subscribe to the user's Firestore document
    const subscriber = onSnapshot(
      userDocRef,
      (documentSnapshot) => {
        const data = documentSnapshot.data() as UserProfile | undefined;
        const exists = typeof documentSnapshot.exists === 'function'
          ? documentSnapshot.exists()
          : !!documentSnapshot.exists;

        if (exists && data) {
          setProfile({
            userName: data.userName || "Rider",
            phoneNumber: data.phoneNumber || user.phoneNumber || "",
            avatarInitials: data.avatarInitials || "R",
            avatarBackgroundColor: data.avatarBackgroundColor || "#c7df00",
            avatarTextColor: data.avatarTextColor || "#111923",
            avatarUri: data.avatarUri || "",
            isIgnitionLocked: data.isIgnitionLocked ?? false,
            isImmobilised: data.isImmobilised ?? false,
            totalKm: data.totalKm ?? 8420,
            totalRides: data.totalRides ?? 142,
            avgScore: data.avgScore ?? 87,
            achievements: data.achievements ?? defaultAchievements,
          });
        } else {
          // User doc doesn't exist yet, fallback to default registration state
          setProfile({
            userName: "New Rider",
            phoneNumber: user.phoneNumber || "",
            avatarInitials: "NR",
            avatarBackgroundColor: "#c7df00",
            avatarTextColor: "#111923",
            avatarUri: "",
            isIgnitionLocked: false,
            isImmobilised: false,
            totalKm: 0,
            totalRides: 0,
            avgScore: 100,
            achievements: [], // Start empty for new users
          });
        }
        setLoadingProfile(false);
      },
      (error) => {
        console.error("Error fetching user profile:", error);
        // Fallback to a default profile so the UI still displays data
        setProfile({
          userName: "Rider",
          phoneNumber: user.phoneNumber || "",
          avatarInitials: "R",
          avatarBackgroundColor: "#c7df00",
          avatarTextColor: "#111923",
          avatarUri: "",
          isIgnitionLocked: false,
          isImmobilised: false,
          totalKm: 8420,
          totalRides: 142,
          avgScore: 87,
          achievements: defaultAchievements,
        });
        setLoadingProfile(false);
      }
    );

    return () => subscriber();
  }, [user]);

  return (
    <UserContext.Provider value={{ profile, loadingProfile }}>
      {children}
    </UserContext.Provider>
  );
};
