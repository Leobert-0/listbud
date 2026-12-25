import type { Language } from "@listbud/i18n";
import { SegmentedControl } from "@listbud/ui";
import { usePreferences } from "@/stores/preferences";

type TextSize = "normal" | "large";
type Motion = "normal" | "reduced";

/** The app's own settings, so they are kept. */
export function GalleryControls() {
  const { language, setLanguage, largeText, setLargeText, reduceMotion, setReduceMotion } = usePreferences();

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
        value={largeText ? "large" : "normal"}
        onChange={(size) => setLargeText(size === "large")}
      />
      <SegmentedControl<Motion>
        label="Motion"
        options={[
          { value: "normal", label: "Full motion" },
          { value: "reduced", label: "Reduced" },
        ]}
        value={reduceMotion ? "reduced" : "normal"}
        onChange={(motion) => setReduceMotion(motion === "reduced")}
      />
    </div>
  );
}
