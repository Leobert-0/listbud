import { expect, type Page, test } from "@playwright/test";

/** What a phone adds to a photo: "turn me by 90 degrees", and a position. 14 degrees north, an invented place. */
function exifWithPosition(): Buffer {
  const tiff = Buffer.alloc(110);
  tiff.write("II*\0", 0, "latin1");
  tiff.writeUInt32LE(8, 4);
  tiff.writeUInt16LE(2, 8);
  const entry = (at: number, tag: number, type: number, count: number, value: number) => {
    tiff.writeUInt16LE(tag, at);
    tiff.writeUInt16LE(type, at + 2);
    tiff.writeUInt32LE(count, at + 4);
    tiff.writeUInt32LE(value, at + 8);
  };
  entry(10, 0x0112, 3, 1, 6);
  entry(22, 0x8825, 4, 1, 38);
  tiff.writeUInt16LE(2, 38);
  entry(40, 1, 2, 2, "N".charCodeAt(0));
  entry(52, 2, 5, 3, 68);
  for (const [index, number] of [14, 1, 30, 1, 0, 1].entries()) tiff.writeUInt32LE(number, 68 + index * 4);
  const body = Buffer.concat([Buffer.from("Exif\0\0", "latin1"), tiff]);
  const head = Buffer.from([0xff, 0xe1, 0, 0]);
  head.writeUInt16BE(body.length + 2, 2);
  return Buffer.concat([head, body]);
}

/** 4000 by 3000 pixels, lying on its side as a phone stores it, with the grain of a camera and a red corner. */
async function takePhoto(page: Page): Promise<Buffer> {
  const base64 = await page.evaluate(async () => {
    const canvas = document.createElement("canvas");
    canvas.width = 4000;
    canvas.height = 3000;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("no canvas");
    const shade = context.createLinearGradient(0, 0, 4000, 3000);
    shade.addColorStop(0, "#d8cfc0");
    shade.addColorStop(1, "#8d8578");
    context.fillStyle = shade;
    context.fillRect(0, 0, 4000, 3000);
    context.save();
    context.translate(0, 3000);
    context.rotate(-Math.PI / 2);
    context.fillStyle = "#f7f5ef";
    context.fillRect(500, 200, 2000, 3600);
    context.fillStyle = "#222";
    context.font = "64px monospace";
    for (let line = 0; line < 38; line += 1)
      context.fillText(`ITEM ${line}  SAMPLE GOODS     ${line * 7}.50`, 620, 400 + line * 88);
    context.restore();
    const pixels = context.getImageData(0, 0, 4000, 3000);
    let random = 1;
    for (let index = 0; index < pixels.data.length; index += 4) {
      random = (random * 48271) % 2147483647;
      const grain = (random % 13) - 6;
      for (let channel = 0; channel < 3; channel += 1)
        pixels.data[index + channel] = (pixels.data[index + channel] ?? 0) + grain;
    }
    context.putImageData(pixels, 0, 0);
    context.fillStyle = "#ff0000";
    context.fillRect(0, 0, 200, 200);
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.92));
    const bytes = new Uint8Array(await (blob as Blob).arrayBuffer());
    let text = "";
    for (let at = 0; at < bytes.length; at += 32768) text += String.fromCharCode(...bytes.subarray(at, at + 32768));
    return btoa(text);
  });
  const jpeg = Buffer.from(base64, "base64");
  return Buffer.concat([jpeg.subarray(0, 2), exifWithPosition(), jpeg.subarray(2)]);
}

test("a 12-megapixel photo becomes an upright JPEG under 1 MB without its position", async ({ page }) => {
  await page.goto("/dev/device");
  const photo = await takePhoto(page);
  expect(photo.length).toBeGreaterThan(2_000_000);
  expect(photo.includes("Exif")).toBe(true);

  const chooser = page.waitForEvent("filechooser");
  await page.getByRole("button", { name: "Choose a photo" }).click();
  await (await chooser).setFiles({ name: "receipt.jpg", mimeType: "image/jpeg", buffer: photo });
  await expect(page.getByText(/^Got \d+ KB, image\/jpeg/)).toBeVisible();
  await page.getByRole("button", { name: "Prepare the photo" }).click();
  await expect(page.getByText(/1500 x 2000, in \d+ ms/)).toBeVisible();

  const image = page.getByAltText("The last one taken or chosen");
  await expect.poll(() => image.evaluate((element: HTMLImageElement) => element.naturalWidth)).toBe(1500);
  const result = await image.evaluate(async (element: HTMLImageElement) => {
    const bytes = [...new Uint8Array(await (await fetch(element.src)).arrayBuffer())];
    const canvas = document.createElement("canvas");
    canvas.width = 1500;
    canvas.height = 2000;
    const context = canvas.getContext("2d");
    context?.drawImage(element, 0, 0);
    const at = (x: number, y: number) => [...(context?.getImageData(x, y, 1, 1).data ?? [])].slice(0, 3);
    return { bytes, topLeft: at(30, 30), topRight: at(1470, 30) };
  });
  const bytes = Buffer.from(result.bytes);
  expect(bytes.length).toBeLessThan(1_000_000);
  expect([...bytes.subarray(0, 2)]).toEqual([0xff, 0xd8]);
  expect(bytes.includes("Exif")).toBe(false);
  // The first corner of the sensor is the top right of the upright photo.
  expect(result.topRight[0]).toBeGreaterThan(200);
  expect(result.topRight[1]).toBeLessThan(60);
  expect(result.topLeft[1]).toBeGreaterThan(100);
});
