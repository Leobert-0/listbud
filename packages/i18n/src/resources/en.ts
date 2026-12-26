import { ask } from "./en/ask";
import { bills } from "./en/bills";
import { budgets } from "./en/budgets";
import { categories } from "./en/categories";
import { common } from "./en/common";
import { errors } from "./en/errors";
import { expenses } from "./en/expenses";
import { home } from "./en/home";
import { household } from "./en/household";
import { nav } from "./en/nav";
import { privacy } from "./en/privacy";
import { receipts } from "./en/receipts";
import { reminders } from "./en/reminders";
import { reports } from "./en/reports";
import { settings } from "./en/settings";
import { sync } from "./en/sync";
import { welcome } from "./en/welcome";

export const en = {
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
} as const;
