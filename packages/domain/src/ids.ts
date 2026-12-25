import { ulid } from "ulid";

/** Made on the device, so a record has its final ID before any server knows about it. */
export function newId(): string {
  return ulid();
}
