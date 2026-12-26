import type { Language } from "@listbud/i18n";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { deviceStorage } from "./deviceStorage";

export type FormName = "bill" | "payment" | "expense";

type Preferences = {
  language: Language;
  setLanguage: (language: Language) => void;
  /** 115 percent, on every screen. */
  largeText: boolean;
  setLargeText: (largeText: boolean) => void;
  /** On top of the phone's own setting. */
  reduceMotion: boolean;
  setReduceMotion: (reduceMotion: boolean) => void;
  /** Only for sample data, where there is always a household. Otherwise the records say it: see requireStarted.ts. */
  started: boolean;
  setStarted: () => void;
  /** ListBud asks once by itself whether it may send reminders. After that, the person finds it on the Reminders screen. */
  askedForReminders: boolean;
  setAskedForReminders: () => void;
  /** Which forms have "More details" open. */
  detailsOpen: Partial<Record<FormName, boolean>>;
  setDetailsOpen: (form: FormName, open: boolean) => void;
};

export const usePreferences = create<Preferences>()(
  persist(
    (set) => ({
      language: "en",
      setLanguage: (language) => set({ language }),
      largeText: false,
      setLargeText: (largeText) => set({ largeText }),
      reduceMotion: false,
      setReduceMotion: (reduceMotion) => set({ reduceMotion }),
      started: false,
      setStarted: () => set({ started: true }),
      askedForReminders: false,
      setAskedForReminders: () => set({ askedForReminders: true }),
      detailsOpen: {},
      setDetailsOpen: (form, open) => set(({ detailsOpen }) => ({ detailsOpen: { ...detailsOpen, [form]: open } })),
    }),
    { name: "listbud-preferences", storage: deviceStorage, skipHydration: true },
  ),
);

/** Call this before the first render, or the app flashes in the wrong language. The defaults stay when it fails. */
export async function loadPreferences(): Promise<Preferences> {
  await usePreferences.persist.rehydrate();
  return usePreferences.getState();
}
