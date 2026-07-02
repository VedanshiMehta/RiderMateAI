import React from "react";
import { View, Text, StyleSheet, Pressable, Platform } from "react-native";
import { Ionicons } from "@expo/vector-icons";

const accent = "#c7df00";
const ink = "#111923";
const muted = "#65707d";
const paper = "#ffffff";

export default function CustomTabBar({ state, descriptors, navigation }: any) {
  return (
    <View style={styles.tabBarContainer}>
      <View style={styles.tabBar}>
        {state.routes.map((route: any, index: any) => {
          const { options } = descriptors[route.key];
          const label =
            options.tabBarLabel !== undefined
              ? options.tabBarLabel
              : options.title !== undefined
              ? options.title
              : route.name;

          const isFocused = state.index === index;

          const onPress = () => {
            const event = navigation.emit({
              type: "tabPress",
              target: route.key,
              canPreventDefault: true,
            });

            if (!isFocused && !event.defaultPrevented) {
              navigation.navigate(route.name, route.params);
            }
          };

          // Determine Ionicons name based on route
          let iconName = "";
          let isCenter = false;

          switch (route.name) {
            case "home":
              iconName = isFocused ? "home" : "home-outline";
              break;
            case "map":
              iconName = isFocused ? "location" : "location-outline";
              break;
            case "ride":
              isCenter = true;
              break;
            case "group":
              iconName = isFocused ? "people" : "people-outline";
              break;
            case "me":
              iconName = isFocused ? "person" : "person-outline";
              break;
            default:
              iconName = "ellipse-outline";
          }

          if (isCenter) {
            return (
              <View key={route.key} style={styles.centerTabWrapper}>
                <Pressable onPress={onPress} style={styles.centerButton}>
                  <Ionicons name="bicycle" size={28} color={ink} />
                </Pressable>
              </View>
            );
          }

          return (
            <Pressable
              key={route.key}
              onPress={onPress}
              style={styles.tabItem}
            >
              <Ionicons
                name={iconName as any}
                size={24}
                color={isFocused ? accent : muted}
                style={styles.icon}
              />
              <Text style={[styles.tabLabel, { color: isFocused ? accent : muted }]}>
                {label as string}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  tabBarContainer: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 20,
    paddingBottom: Platform.OS === "ios" ? 32 : 24,
    backgroundColor: "transparent",
  },
  tabBar: {
    flexDirection: "row",
    backgroundColor: paper,
    borderRadius: 40,
    height: 72,
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    borderWidth: 1,
    borderColor: "rgba(17, 25, 35, 0.08)",
    // Shadow
    shadowColor: ink,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.05,
    shadowRadius: 16,
    elevation: 10,
  },
  tabItem: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  icon: {
    marginBottom: 4,
  },
  tabLabel: {
    fontFamily: "Inter_500Medium",
    fontSize: 10,
  },
  centerTabWrapper: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  centerButton: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: accent,
    alignItems: "center",
    justifyContent: "center",
    marginTop: -32, // Floats above the tab bar
    borderWidth: 4,
    borderColor: "#fbfbf4", // Matches app background
    // Shadow
    shadowColor: accent,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 8,
  },
});
