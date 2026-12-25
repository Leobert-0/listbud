import { useSession } from "@/stores/session";

/** ui-rules.md: a longer list loads more while scrolling. */
const PART = 100;

type Options<Group> = {
  /** The name of the list. */
  list: string;
  /** Its filter. Another one starts at the top again. */
  of: string;
  rowsIn: (group: Group) => number;
};

/** The first groups of a long list, whole groups only. `showMore` is null when everything is there. */
export function useListParts<Group>(groups: readonly Group[], { list, of, rowsIn }: Options<Group>) {
  const kept = useSession((state) => state.rowsShown[list]);
  const keep = useSession((state) => state.keepRowsShown);
  const count = kept?.of === of ? kept.count : PART;
  let rows = 0;
  const end = groups.findIndex((group) => {
    rows += rowsIn(group);
    return rows >= count;
  });
  const isAll = end === -1 || end === groups.length - 1;
  return {
    shown: isAll ? groups : groups.slice(0, end + 1),
    showMore: isAll ? null : () => keep(list, of, rows + PART),
  };
}
