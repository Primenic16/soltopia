import type { CapacitorConfig } from "@capacitor/cli";

// Store app shell (Android first, then iOS). The UI is the static export in out-mobile/
// (npm run mobile:build); live data comes from the hosted /api over HTTPS (NEXT_PUBLIC_API_BASE).
// appId is permanent once uploaded to Google Play / App Store Connect: confirm it before the first upload.
const config: CapacitorConfig = {
  appId: "app.soltopia.game",
  appName: "Soltopia",
  webDir: "out-mobile",
  backgroundColor: "#4c1d95",
  android: {
    // Only the hosted API over HTTPS; a dev build may opt into cleartext for a local server (see docs/STORE_RELEASE.md).
    allowMixedContent: false,
  },
  ios: {
    contentInset: "never",
    backgroundColor: "#4c1d95",
  },
  plugins: {
    SplashScreen: {
      // Native splash (logo 67 on the splash purple) holds until the web view has painted,
      // then the web splash animation takes over (src/components/Splash.tsx).
      launchAutoHide: false,
      backgroundColor: "#4c1d95",
      showSpinner: false,
      androidScaleType: "CENTER_CROP",
      splashFullScreen: true,
      splashImmersive: false,
    },
    SystemBars: {
      // Edge to edge; the CSS already pads with env(safe-area-inset-*) and viewport-fit=cover.
      insetsHandling: "native",
      initialViewportFitValueHint: "cover",
    },
    LocalNotifications: {
      smallIcon: "ic_stat_soltopia",
      iconColor: "#14F195",
    },
  },
};

export default config;
