import { Skeleton } from "@listbud/ui";

const TILES = ["a", "b", "c", "d", "e", "f"];

export function ReceiptsSkeleton() {
  return (
    <div
      aria-busy
      className="grid grid-cols-3 gap-x-3 gap-y-6 @min-[36rem]:grid-cols-5 @min-[36rem]:gap-x-4 @min-[60rem]:grid-cols-6"
    >
      {TILES.map((tile) => (
        <div key={tile} className="grid gap-2">
          <Skeleton shape="tile" className="aspect-3/4 h-auto w-full" />
          <Skeleton shape="line" />
        </div>
      ))}
    </div>
  );
}
