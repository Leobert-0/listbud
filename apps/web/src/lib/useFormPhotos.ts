import type { Receipt } from "@listbud/domain";
import { useState } from "react";
import type { PhotoChanges } from "./receiptQueries";

type Start = {
  /** Those of the record that is edited. */
  linked?: readonly Receipt[];
  /** Saved already, and waiting for a record. */
  added?: readonly Receipt[];
};

/**
 * The photos of a form. Each is saved as soon as it is taken, as not linked, so that closing the form loses none.
 * The record gets them when the form is saved. Taking one off the form only unlinks it.
 */
export function useFormPhotos({ linked = [], added = [] }: Start = {}) {
  // Kept, because the records are read again while the form is open.
  const [before] = useState(linked);
  const [photos, setPhotos] = useState<readonly Receipt[]>([...linked, ...added]);
  const has = (list: readonly Receipt[], { id }: Receipt) => list.some((photo) => photo.id === id);
  const changes: PhotoChanges = {
    added: photos.filter((photo) => !has(before, photo)).map(({ id }) => id),
    removed: before.filter((photo) => !has(photos, photo)).map(({ id }) => id),
  };
  return {
    photos,
    changes,
    isChanged: changes.added.length + changes.removed.length > 0,
    add: (receipt: Receipt) => setPhotos((all) => [...all, receipt]),
    remove: (receipt: Receipt) => setPhotos((all) => all.filter(({ id }) => id !== receipt.id)),
  };
}
export type FormPhotosState = ReturnType<typeof useFormPhotos>;
