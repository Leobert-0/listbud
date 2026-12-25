export type Size = { width: number; height: number };

/** Shrinks to the limit and keeps the shape. A small image stays as it is. */
export function fitLongestSide({ width, height }: Size, limit: number): Size {
  return scaleBy({ width, height }, limit / Math.max(width, height));
}

/** For a thumbnail: a long receipt is still wide enough to read the name of the shop. */
export function fitShortestSide({ width, height }: Size, limit: number): Size {
  return scaleBy({ width, height }, limit / Math.min(width, height));
}

function scaleBy({ width, height }: Size, scale: number): Size {
  const used = Math.min(1, scale);
  return { width: Math.max(1, Math.round(width * used)), height: Math.max(1, Math.round(height * used)) };
}
