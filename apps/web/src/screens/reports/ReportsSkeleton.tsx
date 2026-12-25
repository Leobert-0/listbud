import { ListCard, Skeleton } from "@listbud/ui";

/** The shape of Reports, so nothing jumps when the records arrive. */
export function ReportsSkeleton() {
  return (
    <div aria-busy className="grid gap-8">
      <Skeleton shape="line" />
      <Skeleton shape="chart" />
      <ListCard>
        <Skeleton shape="row" />
        <Skeleton shape="row" />
        <Skeleton shape="row" />
      </ListCard>
    </div>
  );
}
