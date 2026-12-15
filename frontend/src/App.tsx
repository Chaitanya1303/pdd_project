import React from "react";
import { Platform, StatusBar, StyleSheet, View } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import GlowticsMobile from "./components/GlowticsMobile";
import { C } from "./theme/tokens";

export default function App() {
  return (
    <SafeAreaProvider>
      <StatusBar barStyle="dark-content" backgroundColor={C.bg} />
      <View style={styles.root}>
        <GlowticsMobile />
      </View>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    width: "100%",
    backgroundColor: C.bg,
    minHeight: Platform.OS === "web" ? ("100vh" as any) : undefined,
  },
});
