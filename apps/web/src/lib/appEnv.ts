const DATA_MODES = ["sample", "local"] as const;
const DEVICE_MODES = ["auto", "mock", "real"] as const;

export type DataMode = (typeof DATA_MODES)[number];
export type DeviceMode = (typeof DEVICE_MODES)[number];
export type AppEnv = { dataMode: DataMode; deviceMode: DeviceMode; showDevScreens: boolean };

type RawEnv = {
  readonly DEV: boolean;
  readonly VITE_DATA_MODE?: string | undefined;
  readonly VITE_DEVICE_MODE?: string | undefined;
  readonly VITE_ENABLE_GALLERY?: string | undefined;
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

export function readAppEnv(env: RawEnv): AppEnv {
  return {
    dataMode: pick("VITE_DATA_MODE", env.VITE_DATA_MODE, DATA_MODES, env.DEV ? "sample" : "local"),
    deviceMode: pick("VITE_DEVICE_MODE", env.VITE_DEVICE_MODE, DEVICE_MODES, env.DEV ? "mock" : "auto"),
    showDevScreens: env.DEV || env.VITE_ENABLE_GALLERY === "true",
  };
}

export const appEnv: AppEnv = readAppEnv(import.meta.env);
