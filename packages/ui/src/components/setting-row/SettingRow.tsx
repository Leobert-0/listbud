import { ChevronRight } from "lucide-react";
import { type ReactNode, useId } from "react";
import { Switch } from "../../primitives/switch";
import { ListRow } from "../list/ListRow";

type RowProps = { label: string; value?: string; onPress: () => void };

/** Opens a screen. Goes inside a ListCard. */
export function SettingRow({ label, value, onPress }: RowProps) {
  return (
    <ListRow
      title={label}
      trailing={
        <span className="flex items-center gap-2 text-body text-mute">
          {value}
          <ChevronRight aria-hidden className="size-5" />
        </span>
      }
      onPress={onPress}
    />
  );
}

type SwitchRowProps = {
  label: string;
  helper?: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
};

/** Changes at once. The whole row is the touch target. */
export function SwitchRow({ label, helper, checked, onChange }: SwitchRowProps): ReactNode {
  const id = useId();
  return (
    <li className="flex min-h-16 items-center gap-3 px-4">
      <label htmlFor={id} className="flex min-h-16 min-w-0 flex-1 cursor-pointer flex-col justify-center py-3">
        <span className="text-body font-medium text-ink">{label}</span>
        {helper ? <span className="text-caption text-mute">{helper}</span> : null}
      </label>
      <Switch id={id} checked={checked} onCheckedChange={onChange} />
    </li>
  );
}
