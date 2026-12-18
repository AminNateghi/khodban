import type { ExpoConfig } from "expo/config";

const config: ExpoConfig = {
  name: "Khodban",
  slug: "khodban",
  scheme: "xyz.nateghi.khodban",
  version: "2.3.0",
  orientation: "default",
  icon: "./assets/images/icon.png",
  userInterfaceStyle: "automatic",
  platforms: ["android"],
  android: {
    versionCode: 230,
    package: "xyz.nateghi.khodban",
    predictiveBackGestureEnabled: false,
    softwareKeyboardLayoutMode: "resize",
    permissions: ["POST_NOTIFICATIONS", "VIBRATE"],
    blockedPermissions: ["android.permission.SYSTEM_ALERT_WINDOW"],
  },
  experiments: {
    typedRoutes: true,
    reactCompiler: true,
  },
  plugins: [
    "expo-router",
    [
      "expo-splash-screen",
      {
        backgroundColor: "#F8FAFC",
        image: "./assets/images/icon-transparency.png",
        dark: {
          image: "./assets/images/icon-transparency.png",
          backgroundColor: "#3a3a3a",
        },
        imageWidth: 200,
      },
    ],
    [
      "expo-audio",
      {
        microphonePermission: false,
        recordAudioAndroid: false,
        enableBackgroundPlayback: false,
        enableBackgroundRecording: false,
      },
    ],
    "expo-sqlite",
    "expo-font",
    "expo-image",
    "expo-status-bar",
    "expo-web-browser",
    "expo-notifications",
    "expo-sharing",
    [
      "expo-location",
      {
        isAndroidBackgroundLocationEnabled: true,
        isAndroidForegroundServiceEnabled: true,
        locationWhenInUsePermission:
          "Allow Khodban to use your location to show your speed and record trips.",
      },
    ],
    [
      "expo-file-system",
      {
        supportsOpeningDocumentsInPlace: true,
        enableFileSharing: true,
      },
    ],
    "./plugins/with-android-release-signing",
  ],
};

export default config;
