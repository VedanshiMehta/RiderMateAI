import React, { useEffect, useState } from "react";
import { View, ActivityIndicator, Text, StyleSheet } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { getAuth, signInAnonymously } from "@react-native-firebase/auth";
import { useGroupRide } from "../../context/GroupRideContext";

export default function JoinTripScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { joinTrip } = useGroupRide();
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const handleJoin = async () => {
      try {
        if (!id) return;
        
        const auth = getAuth();
        // If not logged in, silently log them in as a guest
        if (!auth.currentUser) {
          await signInAnonymously(auth);
        }

        // Wait a tiny bit for auth context to catch up
        await new Promise((resolve) => setTimeout(resolve, 500));

        await joinTrip(id as string);
        
        // Route to the group map
        router.replace("/(tabs)/group");
      } catch (err: any) {
        console.error("Failed to join trip:", err);
        setError(err.message || "Could not join the ride");
      }
    };

    handleJoin();
  }, [id]);

  return (
    <View style={styles.container}>
      <ActivityIndicator size="large" color="#c7df00" />
      <Text style={styles.text}>
        {error ? error : `Joining Pack ${id}...`}
      </Text>
      {error && (
        <Text style={styles.goBack} onPress={() => router.replace("/(tabs)/group")}>
          Return to App
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#111923",
    alignItems: "center",
    justifyContent: "center",
  },
  text: {
    color: "#fff",
    marginTop: 20,
    fontFamily: "Inter_500Medium",
  },
  goBack: {
    color: "#c7df00",
    marginTop: 20,
    fontFamily: "Inter_600SemiBold",
  }
});
