import { useEffect, useState } from "react";

/** Tries the two attributes that the Settings screen will set later. */
export function DisplaySettings() {
  const [largeText, setLargeText] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    const { dataset } = document.documentElement;
    if (largeText) dataset.textScale = "large";
    if (reducedMotion) dataset.reducedMotion = "true";
    return () => {
      delete dataset.textScale;
      delete dataset.reducedMotion;
    };
  }, [largeText, reducedMotion]);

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
          checked={reducedMotion}
          onChange={(event) => setReducedMotion(event.target.checked)}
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
