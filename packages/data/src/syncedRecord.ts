export type SyncedRecord = {
  id: string;
  householdId: string;
  rev: number;
  updatedAt: string;
  deletedAt: string | null;
};
/** What a repository fills in. */
export type SyncedKeys = keyof SyncedRecord;
