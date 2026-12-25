import { ListCard, Skeleton } from "@listbud/ui";

export function BillsSkeleton() {
  return (
    <div aria-busy>
      <ListCard>
        <Skeleton shape="row" />
        <Skeleton shape="row" />
        <Skeleton shape="row" />
        <Skeleton shape="row" />
      </ListCard>
    </div>
  );
}
