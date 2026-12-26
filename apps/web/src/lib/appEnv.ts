const DATA_MODES = ["sample", "local"] as const;
const DEVICE_MODES = ["auto", "mock", "real"] as const;

export type DataMode = (typeof DATA_MODES)[number];
export type DeviceMode = (typeof DEVICE_MODES)[number];
export type CloudEnv = { url: string; publishableKey: string };
export type AppEnv = {
  publicDemo: boolean;
  dataMode: DataMode;
  deviceMode: DeviceMode;
  showDevScreens: boolean;
  /** Null: this app has no accounts and no sync. Everything else works. */
  cloud: CloudEnv | null;
  /** In the privacy notice, for questions about somebody's data. A release needs one. */
  contactEmail: string | null;
};

type RawEnv = {
  readonly MODE?: string;
  readonly DEV: boolean;
  readonly VITE_DATA_MODE?: string | undefined;
  readonly VITE_DEVICE_MODE?: string | undefined;
  readonly VITE_ENABLE_GALLERY?: string | undefined;
  readonly VITE_SUPABASE_URL?: string | undefined;
  readonly VITE_SUPABASE_PUBLISHABLE_KEY?: string | undefined;
  readonly VITE_CONTACT_EMAIL?: string | undefined;
};

/** A misspelled mode stops the app at once, so nobody tests sample data believing it is their own. */
function pick<Mode extends string>(
  name: string,
  value: string | undefined,
  modes: readonly Mode[],
  fallback: Mode,
): Mode {
  if (!value) return fallback;
  const mode = modes.find((candidate) => candidate === value);
  if (!mode) throw new Error(`${name} must be one of: ${modes.join(", ")}`);
  return mode;
}

/** Only the key that is meant to be public. A secret key ignores every access rule, and this file is in the app. */
function readCloud(url: string | undefined, publishableKey: string | undefined): CloudEnv | null {
  if (!url && !publishableKey) return null;
  if (!url || !publishableKey) throw new Error("Set both VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY, or none");
  if (!publishableKey.startsWith("sb_publishable_")) {
    throw new Error("VITE_SUPABASE_PUBLISHABLE_KEY must start with sb_publishable_. Never use a secret key here");
  }
  return { url, publishableKey };
}

export function readAppEnv(env: RawEnv): AppEnv {
  if (env.MODE === "demo") {
    return {
      publicDemo: true,
      dataMode: "sample",
      deviceMode: "mock",
      showDevScreens: false,
      cloud: null,
      contactEmail: null,
    };
  }
  return {
    publicDemo: false,
    dataMode: pick("VITE_DATA_MODE", env.VITE_DATA_MODE, DATA_MODES, env.DEV ? "sample" : "local"),
    deviceMode: pick("VITE_DEVICE_MODE", env.VITE_DEVICE_MODE, DEVICE_MODES, env.DEV ? "mock" : "auto"),
    showDevScreens: env.DEV || env.VITE_ENABLE_GALLERY === "true",
    cloud: readCloud(env.VITE_SUPABASE_URL, env.VITE_SUPABASE_PUBLISHABLE_KEY),
    contactEmail: env.VITE_CONTACT_EMAIL || null,
  };
}

export const appEnv: AppEnv = readAppEnv(import.meta.env);
