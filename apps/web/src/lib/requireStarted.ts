import { type ParsedLocation, redirect } from "@tanstack/react-router";
import { usePreferences } from "@/stores/preferences";

const BEFORE_SETUP = ["/welcome", "/sign-in", "/dev"];

/** For the root route: nobody sees the app before there is a household. */
export function requireStarted({ location }: { location: ParsedLocation }): void {
  const allowed = BEFORE_SETUP.some((path) => location.pathname === path || location.pathname.startsWith(`${path}/`));
  if (!allowed && !usePreferences.getState().started) throw redirect({ to: "/welcome", replace: true });
}

/** For the welcome routes: setting up twice would leave the first household behind. */
export function requireNotStarted(): void {
  if (usePreferences.getState().started) throw redirect({ to: "/", replace: true });
}
