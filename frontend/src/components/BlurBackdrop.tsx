import React from "react";
import { Platform, StyleSheet, View } from "react-native";

/**
 * Cross-platform modal backdrop with native translucent tint and web CSS backdrop blur.
 */
export function BlurBackdrop() {
  return (
    <View
      style={[
        StyleSheet.absoluteFill,
        styles.overlay,
        Platform.OS === "web"
          ? ({
              backdropFilter: "blur(10px)",
              WebkitBackdropFilter: "blur(10px)",
            } as object)
          : null,
      ]}
    />
  );
}

const styles = StyleSheet.create({
  overlay: {
    backgroundColor: Platform.OS === "web" ? "rgba(15, 18, 25, 0.55)" : "rgba(15, 18, 25, 0.72)",
  },
});
