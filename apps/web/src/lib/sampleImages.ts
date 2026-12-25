import type { FileStore } from "@listbud/device";
import { ok } from "@listbud/domain";
import { createSampleHousehold, type SampleSeed } from "@listbud/mocks";

/** The drawn receipts of the sample household. They are never written to the device. */
export function withSampleImages(files: FileStore, seed: SampleSeed): FileStore {
  const images = new Map(createSampleHousehold(seed).receiptImages.map(({ receiptId, svg }) => [receiptId, svg]));
  return {
    ...files,
    url: async (id) => {
      const svg = images.get(id);
      return svg ? ok(`data:image/svg+xml,${encodeURIComponent(svg)}`) : files.url(id);
    },
  };
}
