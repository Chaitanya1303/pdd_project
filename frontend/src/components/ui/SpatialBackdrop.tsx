import React from "react";
import { View } from "react-native";

/**
 * Native fallback for SpatialBackdrop (no-op; native uses ImageBackground).
 */
export function SpatialBackdrop() {
  return <View pointerEvents="none" />;
}
