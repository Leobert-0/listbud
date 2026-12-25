import { Preferences as NativePreferences } from "@capacitor/preferences";
import type { Language } from "@listbud/i18n";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

export type FormName = "bill" | "payment" | "expense";

type Preferences = {
  language: Language;
  setLanguage: (language: Language) => void;
  /** False until someone has a household on this device. Until then the app opens at /welcome. */
  started: boolean;
  setStarted: () => void;
  /** Which forms have "More details" open. */
  detailsOpen: Partial<Record<FormName, boolean>>;
  setDetailsOpen: (form: FormName, open: boolean) => void;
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
      started: false,
      setStarted: () => set({ started: true }),
      detailsOpen: {},
      setDetailsOpen: (form, open) => set(({ detailsOpen }) => ({ detailsOpen: { ...detailsOpen, [form]: open } })),
    }),
    { name: "listbud-preferences", storage: createJSONStorage(() => storage), skipHydration: true },
  ),
);

/** Call this before the first render, or the app flashes in the wrong language. The defaults stay when it fails. */
export async function loadPreferences(): Promise<Preferences> {
  await usePreferences.persist.rehydrate();
  return usePreferences.getState();
}
