import { Skeleton } from "@listbud/ui";

export function SkeletonSection() {
  return (
    <>
      <div className="flex items-center gap-3">
        <Skeleton shape="tile" />
        <Skeleton shape="line" />
      </div>
      <div className="divide-y divide-hairline rounded-lg bg-surface">
        <Skeleton shape="row" />
        <Skeleton shape="row" />
      </div>
      <div className="hl-card">
        <Skeleton shape="chart" />
      </div>
    </>
  );
}
