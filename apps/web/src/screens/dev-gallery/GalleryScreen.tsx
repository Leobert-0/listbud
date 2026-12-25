import { Toaster } from "@listbud/ui";
import { useTranslation } from "react-i18next";
import { BrandSection } from "./BrandSection";
import { ButtonSection } from "./ButtonSection";
import { ContentSection } from "./ContentSection";
import { FieldSection } from "./FieldSection";
import { FormSection } from "./FormSection";
import { MotionSection } from "./MotionSection";
import { OverlaySection } from "./OverlaySection";
import { Section } from "./Section";
import { SkeletonSection } from "./SkeletonSection";

/** For developers, so its headings are not translated. Hover, press and focus are tried by hand. */
export function GalleryScreen() {
  const { t } = useTranslation("common");
  return (
    <main className="mx-auto grid max-w-phone gap-12 px-4 pt-[calc(var(--safe-top)+16px)] pb-[calc(var(--safe-bottom)+32px)]">
      <h1 className="text-heading-lg">Gallery</h1>
      <Section title="Button">
        <ButtonSection />
      </Section>
      <FieldSection />
      <OverlaySection />
      <Section title="Skeleton">
        <SkeletonSection />
      </Section>
      <Section title="Motion">
        <MotionSection />
      </Section>
      <ContentSection />
      <FormSection />
      <BrandSection />
      <Toaster label={t("notifications")} />
    </main>
  );
}
