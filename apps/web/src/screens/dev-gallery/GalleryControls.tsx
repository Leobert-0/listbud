import type { Language } from "@listbud/i18n";
import { SegmentedControl } from "@listbud/ui";
import { useEffect, useState } from "react";
import { usePreferences } from "@/stores/preferences";

type TextSize = "normal" | "large";
type Motion = "normal" | "reduced";

/** Language is the app's own setting and is kept. The other two last until the gallery closes; item 20 saves them. */
export function GalleryControls() {
  const language = usePreferences((state) => state.language);
  const setLanguage = usePreferences((state) => state.setLanguage);
  const [textSize, setTextSize] = useState<TextSize>("normal");
  const [motion, setMotion] = useState<Motion>("normal");

  useEffect(() => {
    const { dataset } = document.documentElement;
    if (textSize === "large") dataset.textScale = "large";
    if (motion === "reduced") dataset.reducedMotion = "true";
    return () => {
      delete dataset.textScale;
      delete dataset.reducedMotion;
    };
  }, [textSize, motion]);

  return (
    <div className="grid gap-3">
      <SegmentedControl<Language>
        label="App language"
        options={[
          { value: "en", label: "English" },
          { value: "fil", label: "Filipino" },
        ]}
        value={language}
        onChange={setLanguage}
      />
      <SegmentedControl<TextSize>
        label="Text size"
        options={[
          { value: "normal", label: "Normal text" },
          { value: "large", label: "Larger text" },
        ]}
        value={textSize}
        onChange={setTextSize}
      />
      <SegmentedControl<Motion>
        label="Motion"
        options={[
          { value: "normal", label: "Full motion" },
          { value: "reduced", label: "Reduced" },
        ]}
        value={motion}
        onChange={setMotion}
      />
    </div>
  );
}
