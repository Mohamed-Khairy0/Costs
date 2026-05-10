import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "ai.moneypilot.app",
  appName: "MoneyPilot AI",
  webDir: "dist",
  backgroundColor: "#07100d",
  server: {
    androidScheme: "https",
  },
};

export default config;
