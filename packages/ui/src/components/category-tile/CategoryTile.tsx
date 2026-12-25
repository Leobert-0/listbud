import {
  Bus,
  Droplet,
  Flame,
  GraduationCap,
  HeartPulse,
  House,
  Landmark,
  type LucideIcon,
  Package,
  Repeat,
  ShieldCheck,
  ShoppingBasket,
  Smartphone,
  Utensils,
  Wifi,
  Wrench,
  Zap,
} from "lucide-react";
import { cn } from "../../lib/cn";

/** The names that a category can have. The ledger's list has to match, or the app does not compile. */
const icons = {
  zap: Zap,
  droplet: Droplet,
  wifi: Wifi,
  smartphone: Smartphone,
  house: House,
  landmark: Landmark,
  "shield-check": ShieldCheck,
  repeat: Repeat,
  "graduation-cap": GraduationCap,
  "shopping-basket": ShoppingBasket,
  flame: Flame,
  utensils: Utensils,
  bus: Bus,
  "heart-pulse": HeartPulse,
  wrench: Wrench,
  package: Package,
} as const satisfies Record<string, LucideIcon>;
export type CategoryIcon = keyof typeof icons;

type Props = { category: { icon: CategoryIcon }; size?: 40 | 48 };

export function CategoryGlyph({ icon, className }: { icon: CategoryIcon; className: string }) {
  const Icon = icons[icon];
  return <Icon aria-hidden className={className} />;
}

/** The name of the category is always beside it, so the picture is hidden from screen readers. */
export function CategoryTile({ category, size = 40 }: Props) {
  return (
    <span
      aria-hidden
      className={cn(
        "grid shrink-0 place-items-center rounded-sm bg-canvas text-ink-muted",
        size === 40 ? "size-10" : "size-12",
      )}
    >
      <CategoryGlyph icon={category.icon} className={size === 40 ? "size-5" : "size-6"} />
    </span>
  );
}
