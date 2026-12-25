import { ListCard, Skeleton } from "@listbud/ui";

/** The shape of Home, so nothing jumps when the records arrive. */
export function HomeSkeleton() {
  return (
    <div aria-busy className="grid gap-8">
      <Skeleton shape="chart" />
      <ListCard>
        <Skeleton shape="row" />
        <Skeleton shape="row" />
        <Skeleton shape="row" />
      </ListCard>
      <Skeleton shape="chart" />
    </div>
  );
}
