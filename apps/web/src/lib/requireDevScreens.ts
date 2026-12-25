import { notFound } from "@tanstack/react-router";
import { appEnv } from "@/lib/appEnv";

/** For the beforeLoad of every /dev route, so a release never shows one. */
export function requireDevScreens(): void {
  if (!appEnv.showDevScreens) throw notFound();
}
