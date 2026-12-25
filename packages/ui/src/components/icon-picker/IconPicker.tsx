import { useId } from "react";
import { cn } from "../../lib/cn";
import { CategoryGlyph, type CategoryIcon } from "../category-tile/CategoryTile";

type Props = {
  label: string;
  /** `name` says what the picture shows, for people who do not see it. */
  options: readonly { icon: CategoryIcon; name: string }[];
  value: CategoryIcon;
  onChange: (icon: CategoryIcon) => void;
};

/** The picture of a category. Real radio buttons, so the arrow keys work. */
export function IconPicker({ label, options, value, onChange }: Props) {
  const group = useId();
  return (
    <fieldset className="min-w-0">
      <legend className="mb-2 text-caption font-medium text-ink">{label}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map(({ icon, name }) => (
          <label
            key={icon}
            className={cn(
              "relative grid size-12 cursor-pointer place-items-center rounded-sm border transition-colors duration-fast has-focus-visible:outline-2 has-focus-visible:outline-ink has-focus-visible:outline-offset-2",
              icon === value ? "border-navy bg-navy text-surface" : "border-slate-edge bg-surface text-ink-muted",
            )}
          >
            <input
              type="radio"
              name={group}
              aria-label={name}
              checked={icon === value}
              onChange={() => onChange(icon)}
              className="sr-only"
            />
            <CategoryGlyph icon={icon} className="size-6" />
          </label>
        ))}
      </div>
    </fieldset>
  );
}
