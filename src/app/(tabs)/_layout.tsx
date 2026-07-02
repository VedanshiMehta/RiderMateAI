import { Tabs } from "expo-router";
import React from "react";
import { View, StyleSheet } from "react-native";
import CustomTabBar from "../../components/CustomTabBar";

export default function TabLayout() {
  return (
    <View style={{ flex: 1 }}>
      <Tabs
        screenOptions={{
          headerShown: false,
        }}
        tabBar={(props: any) => <CustomTabBar {...props} />}
      >
        <Tabs.Screen name="home" options={{ title: "Home" }} />
        <Tabs.Screen name="map" options={{ title: "Map" }} />
        <Tabs.Screen name="ride" options={{ title: "Ride" }} />
        <Tabs.Screen name="group" options={{ title: "Group" }} />
        <Tabs.Screen name="me" options={{ title: "Me" }} />
      </Tabs>
    </View>
  );
}
