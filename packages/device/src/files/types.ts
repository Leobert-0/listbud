import type { Result } from "@homeledger/domain";

export type FileStore = {
  put(id: string, blob: Blob): Promise<Result<void>>;
  /** A URL an <img> can load. In a browser it is an object URL: revoke it when the image goes away. */
  url(id: string): Promise<Result<string>>;
  delete(id: string): Promise<Result<void>>;
};

/** Where the browser keeps blobs. The app passes in the database table, because this package may not import it. */
export type BlobStorage = {
  get(id: string): Promise<Blob | undefined>;
  put(id: string, blob: Blob): Promise<void>;
  delete(id: string): Promise<void>;
};
