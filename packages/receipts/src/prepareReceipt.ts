import { err, logError, ok, type Receipt, type Result } from "@listbud/domain";
import { MAX_FILE_BYTES, prepareImage, type RotateDeg } from "./prepareImage";

export type PreparedReceipt = Pick<Receipt, "mimeType" | "width" | "height"> & {
  file: Blob;
  /** Null for a PDF, which shows an icon instead. */
  thumbnail: Blob | null;
};

const CONTEXT = "[receipts/prepareReceipt]";

/** Makes what the file store keeps from what the camera, the gallery or a file gave. A PDF is kept as it is. */
export async function prepareReceipt(source: Blob, rotateDeg: RotateDeg = 0): Promise<Result<PreparedReceipt>> {
  if (await isPdf(source)) {
    if (source.size > MAX_FILE_BYTES) {
      return err({ code: "invalid-data", messageKey: "errors:files.pdfTooLarge", context: CONTEXT });
    }
    // Some sources send no type, and the file store needs the right one.
    const file = new Blob([source], { type: "application/pdf" });
    return ok({ mimeType: "application/pdf", file, thumbnail: null, width: null, height: null });
  }
  try {
    const { photo, thumbnail } = await prepareImage(source, rotateDeg);
    const { width, height, blob } = photo;
    return ok({ mimeType: "image/jpeg", file: blob, thumbnail: thumbnail.blob, width, height });
  } catch (cause) {
    logError(CONTEXT, cause);
    return err({ code: "invalid-data", messageKey: "errors:files.notAPhoto", cause, context: CONTEXT });
  }
}

/** By its first letters, because a name or a type can be wrong. */
const isPdf = async (source: Blob): Promise<boolean> => (await source.slice(0, 5).text()) === "%PDF-";
