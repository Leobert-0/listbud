import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "com.listbud.app", // a placeholder until the team picks the final one; it is fixed after the first store release
  appName: "ListBud",
  webDir: "dist",
  plugins: {
    LocalNotifications: { smallIcon: "ic_stat_listbud", iconColor: "#1c273a" },
  },
};

export default config;
