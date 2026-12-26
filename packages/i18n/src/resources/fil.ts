import type { Translation } from "../keys";
import type { en } from "./en";
import { ask } from "./fil/ask";
import { bills } from "./fil/bills";
import { budgets } from "./fil/budgets";
import { categories } from "./fil/categories";
import { common } from "./fil/common";
import { errors } from "./fil/errors";
import { expenses } from "./fil/expenses";
import { home } from "./fil/home";
import { household } from "./fil/household";
import { nav } from "./fil/nav";
import { privacy } from "./fil/privacy";
import { receipts } from "./fil/receipts";
import { reminders } from "./fil/reminders";
import { reports } from "./fil/reports";
import { settings } from "./fil/settings";
import { sync } from "./fil/sync";
import { welcome } from "./fil/welcome";

/** Must have every key that English has. A missing one is a type error. */
export const fil = {
  common,
  welcome,
  nav,
  home,
  bills,
  expenses,
  privacy,
  receipts,
  reports,
  budgets,
  reminders,
  ask,
  household,
  settings,
  sync,
  categories,
  errors,
} as const satisfies Translation<typeof en>;
