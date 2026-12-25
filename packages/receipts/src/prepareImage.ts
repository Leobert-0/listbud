import { fitLongestSide, fitShortestSide, type Size } from "./fitImage";

export const RECEIPT_MAX_EDGE_PX = 2000;
const THUMBNAIL_EDGE_PX = 320;
const JPEG_QUALITY = 0.8;
/** For the rare photo that is still too large. */
const LOW_JPEG_QUALITY = 0.6;
/** The limit of the storage bucket. */
export const MAX_FILE_BYTES = 5 * 1024 * 1024;

export type RotateDeg = 0 | 90 | 180 | 270;
export type PreparedImage = Size & { blob: Blob };

/**
 * Shrinks, turns and encodes the photo again, which also drops everything hidden in the original, such as where it was
 * taken. Throws when the file is not an image.
 */
export async function prepareImage(
  source: Blob,
  rotateDeg: RotateDeg,
): Promise<{ photo: PreparedImage; thumbnail: PreparedImage }> {
  const bitmap = await createImageBitmap(source, { imageOrientation: "from-image" });
  try {
    const photo = draw(bitmap, fitLongestSide(bitmap, RECEIPT_MAX_EDGE_PX), rotateDeg);
    // From the smaller photo, which is quicker than reading all pixels of the camera again.
    const thumbnail = draw(photo, fitShortestSide(photo, THUMBNAIL_EDGE_PX), 0);
    let blob = await encode(photo, JPEG_QUALITY);
    if (blob.size > MAX_FILE_BYTES) blob = await encode(photo, LOW_JPEG_QUALITY);
    return {
      photo: { blob, width: photo.width, height: photo.height },
      thumbnail: { blob: await encode(thumbnail, JPEG_QUALITY), width: thumbnail.width, height: thumbnail.height },
    };
  } finally {
    bitmap.close();
  }
}

function draw(source: ImageBitmap | HTMLCanvasElement, { width, height }: Size, rotateDeg: RotateDeg) {
  const sideways = rotateDeg === 90 || rotateDeg === 270;
  const canvas = document.createElement("canvas");
  canvas.width = sideways ? height : width;
  canvas.height = sideways ? width : height;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("2D canvas is not available");
  context.imageSmoothingQuality = "high";
  // A JPEG has no transparency, and a screenshot with some would turn black.
  context.fillStyle = "white";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.translate(canvas.width / 2, canvas.height / 2);
  context.rotate((rotateDeg * Math.PI) / 180);
  context.drawImage(source, -width / 2, -height / 2, width, height);
  return canvas;
}

/**
 * Not canvas.toBlob(): Chrome does that work when the page is idle, and in the Android WebView it always waited four
 * seconds before it began. This gives the same file at once.
 */
async function encode(canvas: HTMLCanvasElement, quality: number): Promise<Blob> {
  const url = canvas.toDataURL("image/jpeg", quality);
  // What a canvas gives when it is too large for the device.
  if (!url.startsWith("data:image/jpeg")) throw new Error("The photo could not be encoded");
  return (await fetch(url)).blob();
}
