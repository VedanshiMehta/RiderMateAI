import { Redirect } from "expo-router";
import { useAuth } from "../context/AuthContext";
import { ActivityIndicator, View } from "react-native";

export default function Index() {
  const { user, initializing } = useAuth();

  if (initializing) {
    return (
      <View style={{ flex: 1, justifyContent: "center", alignItems: "center", backgroundColor: "#fbfbf4" }}>
        <ActivityIndicator size="large" color="#c7df00" />
      </View>
    );
  }

  if (user) {
    return <Redirect href={"/(tabs)/home" as never} />;
  }

  return <Redirect href={"/(onboarding)" as never} />;
}
