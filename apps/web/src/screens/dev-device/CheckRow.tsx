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
      <button
        type="button"
        onClick={onRun}
        className="min-h-12 rounded-full border border-ink bg-slate px-6 py-2 text-body-lg text-surface active:scale-[0.98]"
      >
        {action}
      </button>
      <p role="status" className="text-caption text-mute">
        {result ?? "Not run yet"}
      </p>
      {children}
    </li>
  );
}
