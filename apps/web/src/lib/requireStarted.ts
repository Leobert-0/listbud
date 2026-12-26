import { type ParsedLocation, redirect } from "@tanstack/react-router";
import { usePreferences } from "@/stores/preferences";
import { appEnv } from "./appEnv";
import { householdQuery } from "./queries";
import type { RouterContext } from "./requireEditor";

const BEFORE_SETUP = ["/welcome", "/sign-in", "/dev"];

/**
 * The records decide, not a preference: Android can clear one and keep the other. When the records cannot be read this
 * throws, and ErrorScreen says so. Offering to start again would make a second household beside the first.
 */
export async function hasStarted({ queryClient, repositories, isSample }: RouterContext): Promise<boolean> {
  if (isSample) return appEnv.publicDemo || usePreferences.getState().started;
  return (await queryClient.ensureQueryData(householdQuery(repositories))) !== null;
}

type Input = { context: RouterContext; location: ParsedLocation };

/** For the root route: nobody sees the app before there is a household. */
export async function requireStarted({ context, location }: Input): Promise<void> {
  const allowed = BEFORE_SETUP.some((path) => location.pathname === path || location.pathname.startsWith(`${path}/`));
  // A public example must never prompt visitors for credentials or household details.
  if (appEnv.publicDemo && (allowed || location.pathname === "/sync")) {
    throw redirect({ to: "/", replace: true });
  }
  if (!allowed && !(await hasStarted(context))) throw redirect({ to: "/welcome", replace: true });
}

/** For the welcome routes: setting up twice would leave the first household behind. */
export async function requireNotStarted({ context }: { context: RouterContext }): Promise<void> {
  if (await hasStarted(context)) throw redirect({ to: "/", replace: true });
}
