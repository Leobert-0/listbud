import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "com.homeledger.app", // a placeholder until the team picks the final one; it is fixed after the first store release
  appName: "HomeLedger",
  webDir: "dist",
  plugins: {
    LocalNotifications: { smallIcon: "ic_stat_homeledger", iconColor: "#1c273a" },
  },
};

export default config;
