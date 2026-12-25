import type { ReactNode } from "react";

type Props = {
  title: string;
  action: string;
  result: string | undefined;
  onRun: () => void;
  children?: ReactNode;
};

export function CheckRow({ title, action, result, onRun, children }: Props) {
  return (
    <li className="grid justify-items-start gap-3 p-4">
      <h2 className="text-body font-medium text-ink">{title}</h2>
      <button type="button" onClick={onRun} className="hl-button-slate">
        {action}
      </button>
      <p role="status" className="text-caption text-mute">
        {result ?? "Not run yet"}
      </p>
      {children}
    </li>
  );
}
