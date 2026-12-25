import type { ReactNode } from "react";
import { BrandSection } from "./BrandSection";
import { ButtonSection } from "./ButtonSection";
import { ContentSection } from "./ContentSection";
import { FieldSection } from "./FieldSection";
import { FormSection } from "./FormSection";
import { GalleryControls } from "./GalleryControls";
import { MotionSection } from "./MotionSection";
import { OverlaySection } from "./OverlaySection";
import { ReceiptSection } from "./ReceiptSection";
import { RecordSection } from "./RecordSection";
import { Section } from "./Section";
import { SettingSection } from "./SettingSection";
import { ShellSection } from "./ShellSection";
import { SkeletonSection } from "./SkeletonSection";

/** For developers, so its headings are not translated. Hover, press and focus are tried by hand. */
export function GalleryScreen() {
  return (
    <main className="mx-auto grid max-w-phone gap-16 px-4 pt-[calc(var(--safe-top)+16px)] pb-[calc(var(--safe-bottom)+32px)]">
      <div className="grid gap-6">
        <h1 className="text-heading-xl">Gallery</h1>
        <GalleryControls />
      </div>
      <Group title="Primitives">
        <Section title="Button">
          <ButtonSection />
        </Section>
        <FieldSection />
        <OverlaySection />
        <Section title="Skeleton">
          <SkeletonSection />
        </Section>
      </Group>
      <Group title="Movement">
        <Section title="Motion">
          <MotionSection />
        </Section>
      </Group>
      <Group title="Content">
        <ContentSection />
      </Group>
      <Group title="Bills and expenses">
        <RecordSection />
      </Group>
      <Group title="Receipts">
        <ReceiptSection />
      </Group>
      <Group title="Form fields">
        <FormSection />
        <SettingSection />
      </Group>
      <Group title="Brand">
        <BrandSection />
      </Group>
      <Group title="Layout">
        <ShellSection />
      </Group>
    </main>
  );
}

/** The groups of ui-registry.md. */
function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="grid gap-10">
      <h2 className="text-heading-lg">{title}</h2>
      {children}
    </div>
  );
}
