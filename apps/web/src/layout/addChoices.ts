import { Camera, ListChecks, Wallet } from "lucide-react";

/** Expense is in the middle, because it is used most and is the easiest to reach. */
export const addChoices = [
  { to: "/capture", name: "photo", icon: Camera },
  { to: "/expenses/new", name: "expense", icon: Wallet },
  { to: "/bills/new", name: "bill", icon: ListChecks },
] as const;
