import path from "node:path";

/**
 * Build Appium W3C capabilities for GlowTics mobile app (Android / iOS).
 * Matches package/bundleIdentifier in mobile-app/GlowTics/app.json.
 */
export function getCapabilities(platform = process.env.MOBILE_PLATFORM || "android") {
  const normalized = platform.toLowerCase();

  if (normalized === "ios") {
    const caps = {
      platformName: "iOS",
      "appium:automationName": "XCUITest",
      "appium:deviceName": process.env.IOS_DEVICE_NAME || "iPhone 15",
      "appium:platformVersion": process.env.IOS_PLATFORM_VERSION || "17.5",
      "appium:bundleId": process.env.IOS_BUNDLE_ID || "com.akashkrish10.glowtics",
      "appium:noReset": process.env.APPIUM_NO_RESET === "true",
      "appium:newCommandTimeout": 180,
    };
    if (process.env.IOS_APP_PATH) {
      caps["appium:app"] = path.resolve(process.env.IOS_APP_PATH);
    }
    return caps;
  }

  const caps = {
    platformName: "Android",
    "appium:automationName": "UiAutomator2",
    "appium:deviceName": process.env.ANDROID_DEVICE_NAME || "Android Emulator",
    "appium:platformVersion": process.env.ANDROID_PLATFORM_VERSION || "14",
    "appium:appPackage": process.env.ANDROID_APP_PACKAGE || "com.akashkrish10.glowtics",
    "appium:appActivity": process.env.ANDROID_APP_ACTIVITY || ".MainActivity",
    "appium:autoGrantPermissions": true,
    "appium:noReset": process.env.APPIUM_NO_RESET === "true",
    "appium:newCommandTimeout": 180,
  };
  if (process.env.ANDROID_APK_PATH) {
    caps["appium:app"] = path.resolve(process.env.ANDROID_APK_PATH);
  }
  return caps;
}

export function getAppiumServerOptions() {
  return {
    hostname: process.env.APPIUM_HOST || "127.0.0.1",
    port: Number.parseInt(process.env.APPIUM_PORT || "4723", 10),
    path: process.env.APPIUM_PATH || "/",
    logLevel: process.env.WDIO_LOG_LEVEL || "warn",
  };
}
