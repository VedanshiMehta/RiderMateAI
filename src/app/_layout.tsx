import { Stack, useRouter, useSegments, useRootNavigationState } from "expo-router";
import { useFonts, Oswald_700Bold } from "@expo-google-fonts/oswald";
import { Inter_400Regular, Inter_500Medium, Inter_600SemiBold } from "@expo-google-fonts/inter";
import { RobotoMono_400Regular, RobotoMono_500Medium } from "@expo-google-fonts/roboto-mono";
import { AuthProvider, useAuth } from "../context/AuthContext";
import { UserProvider } from "../context/UserContext";
import { RouteProvider } from "../context/RouteContext";
import { LocationProvider } from "../context/LocationContext";
import { RideProvider } from "../context/RideContext";
import { useEffect } from "react";

function RootLayoutNav() {
  const { user, initializing } = useAuth();
  const segments = useSegments();
  const router = useRouter();
  const navigationState = useRootNavigationState();

  useEffect(() => {
    // Expo Router requires the root navigation state to be fully mounted
    // before attempting imperative redirects to prevent React state update crashes.
    if (!navigationState?.key || initializing) return;

    const isUnprotected = segments[0] === "(auth)" || segments[0] === "(onboarding)" || segments[0] === "join";

    if (user && isUnprotected && segments[0] !== "join") {
      router.replace("/(tabs)/home" as never);
    } else if (!user && !isUnprotected && segments.length > 0) {
      router.replace("/(onboarding)" as never);
    }
  }, [user, initializing, segments, router, navigationState?.key]);

  return <Stack screenOptions={{ headerShown: false }} />;
}

import { GestureHandlerRootView } from "react-native-gesture-handler";

import { HazardProvider } from "../context/HazardContext";
import { GroupRideProvider } from "../context/GroupRideContext";
import { BleProvider } from "../contexts/BleContext";

export default function RootLayout() {
  const [loaded] = useFonts({
    Oswald_700Bold,
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    RobotoMono_400Regular,
    RobotoMono_500Medium,
  });

  if (!loaded) {
    return null;
  }

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
        <AuthProvider>
          <UserProvider>
            <BleProvider>
              <HazardProvider>
                <LocationProvider>
                  <RouteProvider>
                    <GroupRideProvider>
                      <RideProvider>
                        <RootLayoutNav />
                      </RideProvider>
                    </GroupRideProvider>
                  </RouteProvider>
              </LocationProvider>
              </HazardProvider>
            </BleProvider>
          </UserProvider>
        </AuthProvider>
    </GestureHandlerRootView>
  );
}
