import { House, ListChecks, type LucideIcon, ReceiptText, TrendingUp, Wallet } from "lucide-react";

export type Tab = {
  to: "/" | "/bills" | "/expenses" | "/receipts" | "/reports";
  name: "home" | "bills" | "expenses" | "receipts" | "reports";
  icon: LucideIcon;
};

export const homeTab: Tab = { to: "/", name: "home", icon: House };
export const tabs: readonly Tab[] = [
  homeTab,
  { to: "/bills", name: "bills", icon: ListChecks },
  { to: "/expenses", name: "expenses", icon: Wallet },
  { to: "/receipts", name: "receipts", icon: ReceiptText },
  { to: "/reports", name: "reports", icon: TrendingUp },
];

export const findTab = (pathname: string): Tab | undefined => tabs.find((tab) => tab.to === pathname);
