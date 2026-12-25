import { fitLongestSide } from "./fitImage";

export type PhotoProblem = "small" | "dark";

/** With fewer pixels across, the small print of a receipt is a blur. */
const SMALL_PX = 500;
/** Paper in poor light is about 80 out of 255. Below this, it is hard to read on a phone. */
const DARK_LEVEL = 50;
/** Enough to know how light a photo is. */
const LOOK_AT_PX = 64;

/** A hint for the person, who decides. Null when the photo looks fine, or cannot be read at all. */
export async function photoProblem(source: Blob): Promise<PhotoProblem | null> {
  try {
    const bitmap = await createImageBitmap(source);
    try {
      if (Math.min(bitmap.width, bitmap.height) < SMALL_PX) return "small";
      return averageLight(bitmap) < DARK_LEVEL ? "dark" : null;
    } finally {
      bitmap.close();
    }
  } catch {
    return null;
  }
}

function averageLight(bitmap: ImageBitmap): number {
  const { width, height } = fitLongestSide(bitmap, LOOK_AT_PX);
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) throw new Error("2D canvas is not available");
  context.drawImage(bitmap, 0, 0, width, height);
  const { data } = context.getImageData(0, 0, width, height);
  let sum = 0;
  // Red, green and blue as the eye sees them. The fourth value is how solid the pixel is.
  for (let i = 0; i < data.length; i += 4) {
    sum += 0.299 * (data[i] ?? 0) + 0.587 * (data[i + 1] ?? 0) + 0.114 * (data[i + 2] ?? 0);
  }
  return sum / (width * height);
}
