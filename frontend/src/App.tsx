import React from "react";
import { Platform, StatusBar, StyleSheet, View } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import GlowticsMobile from "./components/GlowticsMobile";

export default function App() {
  return (
    <SafeAreaProvider>
      <StatusBar barStyle="dark-content" backgroundColor="#F8F8F6" />
      <View style={styles.outer}>
        <View style={styles.shell}>
          <GlowticsMobile />
        </View>
      </View>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  outer: {
    flex: 1,
    backgroundColor: Platform.OS === "web" ? "#ECEAE4" : "#F8F8F6",
    alignItems: Platform.OS === "web" ? "center" : "stretch",
  },
  shell: {
    flex: 1,
    width: "100%",
    maxWidth: Platform.OS === "web" ? 520 : undefined,
    backgroundColor: "#F8F8F6",
    overflow: "hidden",
    ...(Platform.OS === "web"
      ? {
          boxShadow: "0 12px 40px rgba(28, 27, 25, 0.08)",
        }
      : null),
  },
});
