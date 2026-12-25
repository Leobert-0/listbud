import { App } from "@capacitor/app";
import { SystemBars, SystemBarsStyle } from "@capacitor/core";
import { Keyboard } from "@capacitor/keyboard";
import { logError } from "@listbud/domain";
import { toUnsubscribe, type Unsubscribe } from "../subscription";

/** Below this share of the window, the missing part is a keyboard and not a browser bar. */
const KEYBOARD_SHARE = 0.75;

export type SystemAdapter = {
  /** The Android back button or gesture. While someone listens, Android does nothing by itself. */
  onBack(listener: () => void): Unsubscribe;
  /** Puts the app in the background, as the back button does on a home screen. */
  leaveApp(): void;
  onKeyboard(listener: (open: boolean) => void): Unsubscribe;
  /** Light icons in the status bar while a navy screen is open. */
  setDarkSurface(dark: boolean): void;
  /** Asks that the records stay when space runs low. Without it, Android may clear them. False when refused. */
  keepRecords(): Promise<boolean>;
};

/** The Android WebView has the same call as a browser. */
async function keepRecords(): Promise<boolean> {
  try {
    const { storage } = navigator;
    return (await storage?.persisted?.()) || ((await storage?.persist?.()) ?? false);
  } catch (cause) {
    logError("[device/system.keepRecords]", cause);
    return false;
  }
}

export const nativeSystem: SystemAdapter = {
  onBack: (listener) => toUnsubscribe(App.addListener("backButton", listener)),
  leaveApp() {
    App.minimizeApp().catch((cause) => logError("[device/system.leaveApp]", cause));
  },
  onKeyboard(listener) {
    const stops = [
      toUnsubscribe(Keyboard.addListener("keyboardWillShow", () => listener(true))),
      toUnsubscribe(Keyboard.addListener("keyboardWillHide", () => listener(false))),
    ];
    return () => {
      for (const stop of stops) stop();
    };
  },
  setDarkSurface(dark) {
    // The style names the bar's background: Dark has light icons.
    SystemBars.setStyle({ style: dark ? SystemBarsStyle.Dark : SystemBarsStyle.Light }).catch((cause) =>
      logError("[device/system.setDarkSurface]", cause),
    );
  },
  keepRecords,
};

/** A browser has its own back button, and it already moves through the history. */
export const webSystem: SystemAdapter = {
  onBack: () => () => undefined,
  leaveApp: () => undefined,
  onKeyboard(listener) {
    const viewport = window.visualViewport;
    if (!viewport) return () => undefined;
    const report = () => listener(viewport.height < window.innerHeight * KEYBOARD_SHARE);
    viewport.addEventListener("resize", report);
    return () => viewport.removeEventListener("resize", report);
  },
  setDarkSurface: () => undefined,
  keepRecords,
};

export type MockSystem = SystemAdapter & {
  pressBack(): void;
  setKeyboard(open: boolean): void;
  /** How many times the app was left. */
  timesLeft(): number;
};

export function createMockSystem(): MockSystem {
  const backListeners = new Set<() => void>();
  const keyboardListeners = new Set<(open: boolean) => void>();
  let left = 0;
  return {
    onBack(listener) {
      backListeners.add(listener);
      return () => void backListeners.delete(listener);
    },
    leaveApp() {
      left += 1;
    },
    onKeyboard(listener) {
      keyboardListeners.add(listener);
      return () => void keyboardListeners.delete(listener);
    },
    setDarkSurface: () => undefined,
    keepRecords: async () => true,
    pressBack() {
      for (const listener of backListeners) listener();
    },
    setKeyboard(open) {
      for (const listener of keyboardListeners) listener(open);
    },
    timesLeft: () => left,
  };
}
