import { Preferences as NativePreferences } from "@capacitor/preferences";
import type { Language } from "@listbud/i18n";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

type Preferences = {
  language: Language;
  setLanguage: (language: Language) => void;
};

// Native storage on Android, localStorage in a browser. Android never clears it to free space.
const storage = {
  getItem: async (key: string) => (await NativePreferences.get({ key })).value,
  setItem: async (key: string, value: string) => NativePreferences.set({ key, value }),
  removeItem: async (key: string) => NativePreferences.remove({ key }),
};

export const usePreferences = create<Preferences>()(
  persist(
    (set) => ({
      language: "en",
      setLanguage: (language) => set({ language }),
    }),
    { name: "listbud-preferences", storage: createJSONStorage(() => storage), skipHydration: true },
  ),
);

/** Call this before the first render, or the app flashes in the wrong language. The defaults stay when it fails. */
export async function loadPreferences(): Promise<Preferences> {
  await usePreferences.persist.rehydrate();
  return usePreferences.getState();
}
