import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "br.com.rcrambiental.centralmeioambiente",
  appName: "Central Meio Ambiente",
  webDir: "dist/client",
  server: {
    url: "https://central-meioambientebayer.lovable.app",
    cleartext: false,
  },
  android: {
    allowMixedContent: false,
  },
  plugins: {
    SplashScreen: {
      launchShowDuration: 1200,
      launchAutoHide: true,
      backgroundColor: "#16a34a",
      showSpinner: false,
    },
  },
};

export default config;
