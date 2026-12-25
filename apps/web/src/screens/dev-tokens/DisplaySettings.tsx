import { usePreferences } from "@/stores/preferences";

/** The app's own settings, so they are kept. */
export function DisplaySettings() {
  const { largeText, setLargeText, reduceMotion, setReduceMotion } = usePreferences();
  return (
    <div className="grid justify-items-start gap-3">
      <label className="flex min-h-12 items-center gap-3 text-body text-ink">
        <input
          type="checkbox"
          checked={largeText}
          onChange={(event) => setLargeText(event.target.checked)}
          className="size-6 accent-slate"
        />
        Larger text
      </label>
      <label className="flex min-h-12 items-center gap-3 text-body text-ink">
        <input
          type="checkbox"
          checked={reduceMotion}
          onChange={(event) => setReduceMotion(event.target.checked)}
          className="size-6 accent-slate"
        />
        Reduce motion
      </label>
      <p className="animate-shimmer rounded-sm bg-hairline px-4 py-2 text-caption text-ink">
        This block pulses until motion is reduced
      </p>
    </div>
  );
}
