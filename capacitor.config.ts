import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "app.pineros.sue",
  appName: "Sué",
  webDir: "out",
  server: {
    androidScheme: "https",
  },
  ios: {
    contentInset: "never",
    backgroundColor: "#f5f0e8",
  },
  android: {
    backgroundColor: "#f5f0e8",
  },
  plugins: {
    StatusBar: {
      style: "LIGHT",
      backgroundColor: "#f5f0e8",
    },
  },
};

export default config;
