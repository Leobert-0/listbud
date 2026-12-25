import { ReceiptGroup, ReceiptTile } from "@listbud/ui";
import { Section } from "./Section";

const TAKEN_ON = "2026-12-24";
const noop = () => undefined;
const photo = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="240" height="480"><text x="24" y="48" font-size="28">SAMPLE</text></svg>',
)}`;

export function ReceiptSection() {
  const linked = { name: "Bayan Public Market", amount: 1_284_50, takenOn: TAKEN_ON, url: photo } as const;
  return (
    <Section title="Receipt tiles">
      <ReceiptGroup title="December">
        <ReceiptTile {...linked} onPress={noop} />
        <ReceiptTile {...linked} name={null} amount={null} onPress={noop} />
        <ReceiptTile {...linked} name="Water" amount={null} isPdf onPress={noop} />
        <ReceiptTile {...linked} transfer="uploading" onPress={noop} />
        <ReceiptTile {...linked} transfer="downloading" url={undefined} onPress={noop} />
        <ReceiptTile {...linked} url={null} onPress={noop} />
        <ReceiptTile {...linked} name="San Isidro Integrated School Parents Association" url={undefined} />
      </ReceiptGroup>
    </Section>
  );
}
