import { Preferences } from "@capacitor/preferences";
import { createJSONStorage } from "zustand/middleware";

/** Native storage on Android, localStorage in a browser. Android never clears it to free space. Small values only. */
export const deviceStorage = createJSONStorage(() => ({
  getItem: async (key: string) => (await Preferences.get({ key })).value,
  setItem: async (key: string, value: string) => Preferences.set({ key, value }),
  removeItem: async (key: string) => Preferences.remove({ key }),
}));
