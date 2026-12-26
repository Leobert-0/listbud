import type { FileStore } from "@listbud/device";
import { thumbnailId } from "@listbud/receipts";

/** Under another ID, for a receipt that gets a new one. A photo that is not on this device is left out. */
export async function copyReceiptFiles(files: FileStore, from: string, to: string): Promise<void> {
  for (const nameOf of [(id: string) => id, thumbnailId]) {
    const found = await files.url(nameOf(from));
    if (!found.ok) continue;
    const blob = await (await fetch(found.data)).blob();
    if (found.data.startsWith("blob:")) URL.revokeObjectURL(found.data);
    const written = await files.put(nameOf(to), blob);
    if (!written.ok) throw new Error(written.error.code, { cause: written.error });
  }
}
