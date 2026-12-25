import { Capacitor } from "@capacitor/core";

export type Runtime = "native" | "web";

export function detectRuntime(): Runtime {
  return Capacitor.isNativePlatform() ? "native" : "web";
}
