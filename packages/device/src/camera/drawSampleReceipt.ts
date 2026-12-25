const WIDTH = 900;
const HEIGHT = 1400;
const LINES = [
  "SAMPLE STORE",
  "Not a real receipt",
  "",
  "Rice 5 kg          285.00",
  "Eggs, 1 tray       240.00",
  "",
  "TOTAL              525.00",
];

/** An invented receipt for mock mode, so no photo of a real one is ever needed. */
export async function drawSampleReceipt(): Promise<Blob> {
  const canvas = document.createElement("canvas");
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("2D canvas is not available");
  ctx.fillStyle = "white";
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  ctx.fillStyle = "black";
  ctx.font = "44px monospace";
  LINES.forEach((line, index) => {
    ctx.fillText(line, 80, 140 + index * 80);
  });
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.9));
  if (!blob) throw new Error("The sample receipt could not be drawn");
  return blob;
}
