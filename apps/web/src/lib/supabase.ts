import { Preferences } from "@capacitor/preferences";
import { openProject } from "@listbud/sync";
import { appEnv } from "./appEnv";

/** Null without a project: the app runs on this device only. The session is in native storage, which Android keeps. */
export const supabase =
  appEnv.cloud &&
  openProject({
    ...appEnv.cloud,
    storage: {
      getItem: async (key) => (await Preferences.get({ key })).value,
      setItem: (key, value) => Preferences.set({ key, value }),
      removeItem: (key) => Preferences.remove({ key }),
    },
  });
