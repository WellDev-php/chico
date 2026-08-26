import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "br.com.pwell.chico",
  appName: "CHICO",
  webDir: "dist",
  server: {
    androidScheme: "https"
  }
};

export default config;
