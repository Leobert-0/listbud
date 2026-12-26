import type { CopyPhoto, DeviceHousehold, OnlineHousehold } from "@listbud/data";
import { type AppError, err, type JoinInput, ok, type Result } from "@listbud/domain";
import type { HouseholdClient } from "./households";

export type ConnectionState =
  /** This device shows a household of the account. */
  | { kind: "ready" }
  /** Neither the device nor the account has a household. */
  | { kind: "empty" }
  /** The household on this device is not on the server yet. */
  | { kind: "only-here"; mine: string }
  /** It is on the server, and this account is not in it. */
  | { kind: "not-yours"; mine: string }
  /** The account has another household than this device. A viewer cannot add records to it. */
  | { kind: "two"; mine: string; theirs: string; canAdd: boolean };

/** Brings together the household on this device and the account that signed in. It never drops records by itself. */
export type Connection = {
  /** Looks at both sides, and opens the household when there is nothing to choose. */
  check(): Promise<Result<ConnectionState>>;
  /** For "only-here". */
  putOnline(): Promise<Result<void>>;
  /** The records on this device wait for a choice: the state is "two" afterwards, or "ready" on a new device. */
  join(input: JoinInput): Promise<Result<ConnectionState>>;
  /** For "two": adds the records on this device to the household of the account, and opens that. */
  addRecords(): Promise<Result<void>>;
  /** For "two" and "not-yours": what is on this device goes away. The person has made a backup or does not want one. */
  leaveRecords(): Promise<Result<ConnectionState>>;
};

type Parts = {
  households: HouseholdClient;
  device: DeviceHousehold;
  userId: () => Promise<string | null>;
  copyPhoto: CopyPhoto;
};

export function createConnection({ households, device, userId, copyPhoto }: Parts): Connection {
  /** The household that was joined a moment ago, when the account has several. */
  let preferred: string | undefined;

  const signedOut: AppError = {
    code: "not-signed-in",
    messageKey: "errors:account.signInAgain",
    context: "[sync/connection]",
  };

  async function look() {
    const user = await userId();
    if (user === null) return err(signedOut);
    const online = await households.list(user);
    if (!online.ok) return online;
    const here = await device.current();
    if (!here.ok) return here;
    const theirs: OnlineHousehold | undefined =
      online.data.find(({ household }) => household.id === preferred) ?? online.data[0];
    const same = online.data.find(({ household }) => household.id === here.data?.household.id);
    return ok({ user, theirs, same, here: here.data });
  }

  async function check(): Promise<Result<ConnectionState>> {
    const found = await look();
    if (!found.ok) return found;
    const { user, theirs, same, here } = found.data;
    if (same || !here) {
      if (!same && !theirs) return ok({ kind: "empty" });
      const opened = same ? await device.keep(same, user) : theirs && (await device.replaceWith(theirs, user));
      return opened && !opened.ok ? opened : ok({ kind: "ready" });
    }
    const mine = here.household.name;
    const isKnown = here.household.createdBy !== null;
    if (!theirs) return ok({ kind: isKnown ? "not-yours" : "only-here", mine });
    const role = theirs.members.find((member) => member.userId === user)?.role;
    return ok({ kind: "two", mine, theirs: theirs.household.name, canAdd: !isKnown && role !== "viewer" });
  }

  return {
    check,

    async putOnline() {
      const here = await device.current();
      if (!here.ok) return here;
      let household = here.data?.household;
      if (!household) return ok(undefined);
      const { name } = household;
      const register = (id: string) => households.create({ id, name, displayName: here.data?.me?.displayName ?? name });
      let created = await register(household.id);
      if (created.ok && created.data === "taken") {
        const renewed = await device.renewIds(copyPhoto);
        if (!renewed.ok) return renewed;
        household = renewed.data;
        created = await register(household.id);
      }
      if (!created.ok) return created;
      const opened = await check();
      return opened.ok ? ok(undefined) : opened;
    },

    async join(input) {
      const joined = await households.join(input);
      if (!joined.ok) return joined;
      preferred = joined.data;
      return check();
    },

    async addRecords() {
      const found = await look();
      if (!found.ok) return found;
      const { theirs, user } = found.data;
      return theirs ? device.moveInto(theirs, user, copyPhoto) : err(signedOut);
    },

    async leaveRecords() {
      // Look first: without a connection nothing may be cleared.
      const found = await look();
      if (!found.ok) return found;
      const { theirs, user } = found.data;
      const left = theirs ? await device.replaceWith(theirs, user) : await device.clear();
      return left.ok ? ok({ kind: theirs ? "ready" : "empty" }) : left;
    },
  };
}
