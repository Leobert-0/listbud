import { ListCard, Skeleton } from "@listbud/ui";

export function RemindersSkeleton() {
  return (
    <div aria-busy className="grid gap-3">
      <Skeleton shape="line" />
      <ListCard>
        <Skeleton shape="row" />
        <Skeleton shape="row" />
        <Skeleton shape="row" />
      </ListCard>
    </div>
  );
}
