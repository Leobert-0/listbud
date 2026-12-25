import { ListCard, Skeleton } from "@listbud/ui";

export function BudgetsSkeleton() {
  return (
    <div aria-busy className="grid gap-8">
      <Skeleton shape="line" />
      <ListCard>
        <Skeleton shape="row" />
        <Skeleton shape="row" />
      </ListCard>
    </div>
  );
}
