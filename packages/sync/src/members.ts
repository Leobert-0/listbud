import type { DeviceHousehold } from "@listbud/data";
import { type AppError, err, ok, type Result, type Role } from "@listbud/domain";
import type { Connection, ConnectionState } from "./connection";
import type { HouseholdClient } from "./households";
import type { SyncRunner } from "./runner";

/** Who is in the household. All of it needs a connection. */
export type Members = {
  /** A code for one person, for 7 days. The server does not show it again. */
  invite(): Promise<Result<string>>;
  setRole(userId: string, role: Role): Promise<Result<void>>;
  remove(userId: string): Promise<Result<void>>;
  /** Sends what waits, leaves, and clears this device. */
  leave(): Promise<Result<ConnectionState>>;
  /** The person has read that they were removed. Clears this device, also without a connection. */
  acceptRemoval(): Promise<Result<ConnectionState>>;
};

type Parts = {
  households: HouseholdClient;
  device: DeviceHousehold;
  connection: Pick<Connection, "leaveRecords">;
  sync: SyncRunner;
  userId: () => Promise<string | null>;
};

export function createMembers({ households, device, connection, sync, userId }: Parts): Members {
  const notReady: AppError = {
    code: "not-signed-in",
    messageKey: "errors:account.signInAgain",
    context: "[sync/members]",
  };

  /** Runs a step for the household on this device, and reads the members again when it worked. */
  async function withHousehold<T>(step: (householdId: string) => Promise<Result<T>>): Promise<Result<T>> {
    const here = await device.current();
    if (!here.ok) return here;
    return here.data ? step(here.data.household.id) : err(notReady);
  }
  const thenRead = async (result: Result<void>) => {
    if (result.ok) await sync.now();
    return result;
  };

  return {
    invite: () => withHousehold((householdId) => households.invite(householdId)),
    setRole: (member, role) =>
      withHousehold(async (householdId) => thenRead(await households.setRole({ householdId, userId: member }, role))),
    remove: (member) =>
      withHousehold(async (householdId) => thenRead(await households.remove({ householdId, userId: member }))),

    leave: () =>
      withHousehold(async (householdId) => {
        const user = await userId();
        if (user === null) return err(notReady);
        // What was typed here belongs to the household, also after this person is gone.
        await sync.now();
        const { error } = sync.state();
        if (error) return err(error);
        const left = await households.remove({ householdId, userId: user });
        return left.ok ? connection.leaveRecords() : left;
      }),

    async acceptRemoval() {
      const opened = await connection.leaveRecords();
      if (opened.ok || opened.error.code !== "offline") return opened;
      const cleared = await device.clear();
      return cleared.ok ? ok({ kind: "empty" }) : cleared;
    },
  };
}
