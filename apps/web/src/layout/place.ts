import { Gauge, type LucideIcon, Settings, UsersRound } from "lucide-react";
import { findTab, type Tab } from "./tabs";

/** The rows of the sidebar below the tabs. */
export type Page = {
  to: "/budgets" | "/household" | "/settings";
  name: "budgets" | "household" | "settings";
  icon: LucideIcon;
};
export const pages: readonly Page[] = [
  { to: "/budgets", name: "budgets", icon: Gauge },
  { to: "/household", name: "household", icon: UsersRound },
  { to: "/settings", name: "settings", icon: Settings },
];
const settingsPages = ["/categories", "/export", "/privacy", "/reminders", "/sync"];

/**
 * Where a screen goes from 1024 px.
 * tab: in the content, drawn by the shell. record and form: in the side panel, beside the list of their tab.
 * page: in the content. full: without the shell, as on a phone.
 */
export type Place =
  | { kind: "tab" | "record" | "form"; tab: Tab }
  | { kind: "page"; page: Page | null; isTop: boolean }
  | { kind: "full" };

const FORM = /\/(?:new|edit|pay)$/;

export function placeOf(pathname: string): Place {
  const path = pathname === "/" ? pathname : pathname.replace(/\/$/, "");
  const tab = findTab(path);
  if (tab) return { kind: "tab", tab };
  const section = findTab(`/${path.split("/")[1]}`);
  if (section) return { kind: FORM.test(path) ? "form" : "record", tab: section };
  const page = pages.find(({ to }) => to === path);
  if (page) return { kind: "page", page, isTop: true };
  if (settingsPages.includes(path)) return { kind: "page", page: pages[2] ?? null, isTop: false };
  return path === "/ask" ? { kind: "page", page: null, isTop: true } : { kind: "full" };
}

/** The Ask panel can be beside a list or a page. A record that opens takes its place, and M-21 is Ask itself. */
export const hasAskPanel = (place: Place): boolean =>
  place.kind === "tab" || (place.kind === "page" && place.page !== null);
