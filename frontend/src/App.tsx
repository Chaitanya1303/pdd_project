import React from "react";
import { ImageBackground, Platform, StatusBar, StyleSheet, View } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import bgSpatial from "../assets/images/bg-spatial.jpg";
import GlowticsMobile from "./components/GlowticsMobile";
import { SpatialBackdrop } from "./components/ui/SpatialBackdrop";
import { ThemeProvider, useTheme } from "./context/ThemeContext";
import { ToastProvider } from "./context/ToastContext";

function ThemedRoot() {
  const { palette, isLight } = useTheme();
  return (
    <>
      <StatusBar
        barStyle={isLight ? "dark-content" : "light-content"}
        backgroundColor={palette.bg}
      />
      <View style={[styles.root, { backgroundColor: palette.bg }]}>
        <ImageBackground
          source={bgSpatial}
          resizeMode="cover"
          style={styles.bgImage}
          imageStyle={[styles.bgImageInner, isLight ? { opacity: 0.58 } : null]}
        >
          <View
            style={[
              styles.scrim,
              {
                backgroundColor: isLight
                  ? "rgba(239, 247, 244, 0.44)"
                  : "rgba(7, 27, 25, 0.72)",
              },
            ]}
          >
            {!isLight ? <SpatialBackdrop /> : null}
            <GlowticsMobile />
          </View>
        </ImageBackground>
      </View>
    </>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <ToastProvider>
          <ThemedRoot />
        </ToastProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    ...(Platform.OS === "web" ? ({ minHeight: "100vh" } as object) : {}),
  },
  bgImage: {
    flex: 1,
    width: "100%",
    height: "100%",
  },
  bgImageInner: {
    opacity: 0.42,
  },
  scrim: {
    flex: 1,
  },
});
