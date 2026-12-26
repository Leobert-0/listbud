import "fake-indexeddb/auto";
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { createFakeProject, EMAIL_CODE, type FakeProject } from "./fakeProject";
import { dataOf, openPhone, type Phone } from "./openPhone";

let project: FakeProject;
let people = 0;
beforeAll(async () => {
  project = await createFakeProject();
}, 30_000);

/** A new address for every test, because they share one project. */
let ana: { email: string; password: string };
beforeEach(() => {
  people += 1;
  ana = { email: `ana${people}@example.com`, password: "long-enough" };
});

const bill = {
  name: "Water",
  provider: null,
  categoryId: "water" as const,
  defaultAmountCentavos: 500_00,
  recurrence: { frequency: "monthly" as const, firstDueOn: "2026-12-28", lastDueOn: null },
  reminderDays: [3],
  accountLabel: null,
  notes: "",
};
const expense = { amountCentavos: 100_00, categoryId: "groceries" as const, spentOn: "2026-12-25" };
const plain = { merchant: "", method: "cash" as const, note: "" };

const photo = {
  kind: "purchase" as const,
  mimeType: "image/jpeg" as const,
  width: null,
  height: null,
  sizeBytes: 5,
  capturedAt: "2026-12-25T00:00:00.000Z",
};

/** A household that was used without an account. */
async function startOnDevice(phone: Phone, name = "Reyes") {
  const household = dataOf(await phone.records.households.create({ name, displayName: "Liza" }));
  const [me] = dataOf(await phone.records.members.list());
  const saved = dataOf(await phone.records.bills.save(bill, "2026-12-25"));
  await phone.records.expenses.save({ ...expense, ...plain, paidBy: me?.userId ?? null });
  return { household, bill: saved, me };
}
const kindOf = async (phone: Phone) => dataOf(await phone.connection.check()).kind;
const errorOf = async (result: Promise<{ ok: boolean; error?: { messageKey: string } }>) =>
  (await result).error?.messageKey;

async function invite(owner: Phone) {
  const household = dataOf(await owner.records.households.current());
  const { data, error } = await owner.supabase.rpc("create_invite", { p_household_id: household?.id });
  if (error) throw error;
  return String(data);
}

describe("an account", () => {
  it("is made, left and opened again, and says what is wrong", async () => {
    const { account } = openPhone(project);
    const seen: (string | null)[] = [];
    account.onChange((who) => seen.push(who?.email ?? null));
    expect(dataOf(await account.createAccount(ana))).toBe("signed-in");
    dataOf(await account.signOut());
    expect(await errorOf(account.signIn({ ...ana, password: "something" }))).toBe("errors:account.wrong");
    expect(await errorOf(account.createAccount(ana))).toBe("errors:account.exists");
    dataOf(await account.signIn(ana));
    expect(seen).toEqual([null, ana.email, null, ana.email]);
  });

  it("needs the code from the email when the project asks for it", async () => {
    const { account } = openPhone(await createFakeProject({ confirmEmail: true }));
    expect(dataOf(await account.createAccount(ana))).toBe("confirm");
    expect(await errorOf(account.signIn(ana))).toBe("errors:account.notConfirmed");
    expect(await errorOf(account.confirm({ email: ana.email, code: "000000" }))).toBe("errors:account.wrongCode");
    dataOf(await account.sendConfirmCode(ana.email));
    dataOf(await account.confirm({ email: ana.email, code: EMAIL_CODE }));
    dataOf(await account.signIn(ana));
  }, 30_000);

  it("gets a new password with a code, and the code is typed only once", async () => {
    const { account } = openPhone(project);
    await account.createAccount(ana);
    await account.signOut();
    dataOf(await account.sendResetCode(ana.email));
    const input = { email: ana.email, code: EMAIL_CODE, password: "a-new-one" };
    expect(await errorOf(account.setNewPassword({ ...input, code: "000000" }))).toBe("errors:account.wrongCode");
    expect(await errorOf(account.setNewPassword({ ...input, password: ana.password }))).toBe(
      "errors:account.samePassword",
    );
    dataOf(await account.setNewPassword({ ...input, code: "" }));
    await account.signOut();
    dataOf(await account.signIn({ ...ana, password: "a-new-one" }));
  });

  it("says when there is no connection, and signs out without one", async () => {
    const { account, network, records, ...phone } = openPhone(project);
    await account.createAccount(ana);
    network.connected = false;
    expect(await errorOf(phone.connection.check())).toBe("errors:network.offline");
    dataOf(await account.signOut());
    expect(await errorOf(account.signIn(ana))).toBe("errors:network.offline");
    expect(await errorOf(phone.connection.check())).toBe("errors:account.signInAgain");
  });
});

describe("the household on this device", () => {
  it("goes online with its ID and its records, and the account takes the place of the person", async () => {
    const phone = openPhone(project);
    const { household } = await startOnDevice(phone);
    await phone.account.createAccount(ana);
    expect(dataOf(await phone.connection.check())).toEqual({ kind: "only-here", mine: "Reyes" });
    dataOf(await phone.connection.putOnline());

    const now = dataOf(await phone.records.households.current());
    const userId = dataOf(await phone.records.members.currentUserId());
    expect(now).toEqual({ ...household, createdBy: userId });
    expect(dataOf(await phone.records.members.list())).toMatchObject([{ userId, displayName: "Liza", role: "owner" }]);
    expect(dataOf(await phone.records.expenses.list({}))).toMatchObject([{ paidBy: userId }]);
    // Everything that was typed still waits to be sent.
    const waiting = (await phone.db.outbox.toArray()).map(({ entity }) => entity);
    expect(waiting).toEqual(expect.arrayContaining(["bills", "billPeriods", "expenses"]));
    expect(await kindOf(phone)).toBe("ready");
  });

  it("stays when the person signs out, and is there after signing in again", async () => {
    const phone = openPhone(project);
    await startOnDevice(phone);
    await phone.account.createAccount(ana);
    await phone.connection.putOnline();
    await phone.account.signOut();
    expect(dataOf(await phone.records.bills.list())).toHaveLength(1);
    await phone.account.signIn(ana);
    expect(await kindOf(phone)).toBe("ready");
    expect(dataOf(await phone.records.bills.list())).toHaveLength(1);
  });

  it("does not change when the connection fails", async () => {
    const phone = openPhone(project);
    const { household, me } = await startOnDevice(phone);
    await phone.account.createAccount(ana);
    phone.network.connected = false;
    expect(await errorOf(phone.connection.putOnline())).toBe("errors:network.offline");
    expect(await errorOf(phone.connection.leaveRecords())).toBe("errors:network.offline");
    expect(dataOf(await phone.records.households.current())).toEqual(household);
    expect(dataOf(await phone.records.members.list())).toEqual([me]);
  });

  it("is not opened by another account, and can only be left", async () => {
    const phone = openPhone(project);
    await startOnDevice(phone);
    await phone.account.createAccount(ana);
    await phone.connection.putOnline();
    await phone.account.signOut();
    await phone.account.createAccount({ ...ana, email: `marco${people}@example.com` });
    expect(dataOf(await phone.connection.check())).toEqual({ kind: "not-yours", mine: "Reyes" });
    expect(dataOf(await phone.records.bills.list())).toHaveLength(1);
    expect(dataOf(await phone.connection.leaveRecords())).toEqual({ kind: "empty" });
    expect(dataOf(await phone.records.households.current())).toBeNull();
  });

  it("gets new IDs when a restored backup belongs to a household of somebody else", async () => {
    const old = openPhone(project);
    await startOnDevice(old);
    const [paid] = dataOf(await old.records.expenses.list({}));
    const receiptId = "01KDA0000000000000000000AA";
    const linkedTo = { entity: "expense" as const, id: paid?.id ?? "" };
    dataOf(await old.records.receipts.create({ ...photo, id: receiptId, linkedTo }));
    const backup = dataOf(await old.records.backups.create(new Date()));
    await old.account.createAccount(ana);
    await old.connection.putOnline();

    const phone = openPhone(project);
    phone.files.set(`${receiptId} full`, new Blob(["photo"]));
    dataOf(await phone.records.backups.restore(backup));
    await phone.account.createAccount({ ...ana, email: `marco${people}@example.com` });
    expect(await kindOf(phone)).toBe("only-here");
    dataOf(await phone.connection.putOnline());

    const userId = dataOf(await phone.records.members.currentUserId());
    const [newBill] = dataOf(await phone.records.bills.list());
    const [newExpense] = dataOf(await phone.records.expenses.list({}));
    const [newReceipt] = dataOf(await phone.records.receipts.list());
    expect(dataOf(await phone.records.households.current())?.id).not.toBe(backup.household.id);
    expect(newBill?.id).not.toBe(backup.records.bills[0]?.id);
    expect(newExpense?.paidBy).toBe(userId);
    expect(newReceipt?.linkedTo?.id).toBe(newExpense?.id);
    expect(phone.files.has(`${newReceipt?.id} full`)).toBe(true);
    const periods = dataOf(await phone.records.billPeriods.listByDueDate({ from: "2026-12-01", to: "2027-12-31" }));
    expect(periods.length).toBe(backup.records.billPeriods.length);
    for (const period of periods) expect(period.id).toBe(`${newBill?.id}_${period.dueOn}`);
  });
});

describe("a household that is online already", () => {
  async function ownerWithCode() {
    const owner = openPhone(project);
    await startOnDevice(owner, "Santos");
    await owner.account.createAccount({ ...ana, email: `owner${people}@example.com` });
    await owner.connection.putOnline();
    return invite(owner);
  }

  it("opens on a new phone with a code, and again after signing in there", async () => {
    const code = await ownerWithCode();
    const phone = openPhone(project);
    await phone.account.createAccount(ana);
    expect(await kindOf(phone)).toBe("empty");
    expect(await errorOf(phone.connection.join({ code: "AAAAAAAAAA", displayName: "Ana" }))).toBe(
      "errors:inviteCode.notValid",
    );
    expect(dataOf(await phone.connection.join({ code, displayName: "Ana" })).kind).toBe("ready");
    expect(dataOf(await phone.records.households.current())?.name).toBe("Santos");

    const second = openPhone(project);
    await second.account.signIn(ana);
    expect(await kindOf(second)).toBe("ready");
    expect(dataOf(await second.records.members.list()).map(({ displayName }) => displayName)).toEqual(["Liza", "Ana"]);
  });

  it("takes in the records of this device when the person wants that", async () => {
    const code = await ownerWithCode();
    const phone = openPhone(project);
    const { bill: water } = await startOnDevice(phone);
    await phone.records.budgets.save({ categoryId: null, fromMonth: "2026-12", amountCentavos: 100_00 });
    await phone.account.createAccount(ana);
    const state = dataOf(await phone.connection.join({ code, displayName: "Ana" }));
    expect(state).toEqual({ kind: "two", mine: "Reyes", theirs: "Santos", canAdd: true });
    expect(dataOf(await phone.records.households.current())?.name).toBe("Reyes"); // nothing happened yet

    dataOf(await phone.connection.addRecords());
    const home = dataOf(await phone.records.households.current());
    expect(home?.name).toBe("Santos");
    expect(dataOf(await phone.records.bills.list())).toMatchObject([{ id: water.id, householdId: home?.id }]);
    expect(dataOf(await phone.records.budgets.list())).toEqual([]);
    const entities = new Set((await phone.db.outbox.toArray()).map(({ entity }) => entity));
    expect(entities).toEqual(new Set(["bills", "billPeriods", "expenses"]));
    expect(await phone.db.households.count()).toBe(1);
  });

  it("replaces them when the person leaves them", async () => {
    const code = await ownerWithCode();
    const phone = openPhone(project);
    await startOnDevice(phone);
    await phone.records.receipts.create({ ...photo, id: "01KDA0000000000000000000BB", linkedTo: null });
    await phone.account.createAccount(ana);
    await phone.connection.join({ code, displayName: "Ana" });
    expect(dataOf(await phone.connection.leaveRecords()).kind).toBe("ready");
    expect(dataOf(await phone.records.bills.list())).toEqual([]);
    expect(await phone.db.outbox.count()).toBe(0);
    // Its photos are deleted at the next start.
    expect(dataOf(await phone.records.receipts.leftOver(new Date()))).toEqual(["01KDA0000000000000000000BB"]);
  });

  it("keeps who paid when another member signs in on the same phone", async () => {
    const phone = openPhone(project);
    await startOnDevice(phone);
    await phone.account.createAccount(ana);
    dataOf(await phone.connection.putOnline());
    const code = await invite(phone);
    const paidBy = async () => dataOf(await phone.records.expenses.list({}))[0]?.paidBy;
    const liza = await paidBy();
    dataOf(await phone.account.signOut());

    await phone.account.createAccount({ ...ana, email: `second-${ana.email}` });
    expect(dataOf(await phone.connection.join({ code, displayName: "Marco" })).kind).toBe("ready");
    expect(await paidBy()).toBe(liza);
    expect(dataOf(await phone.records.members.currentUserId())).not.toBe(liza);
  });

  it("does not take records from a viewer", async () => {
    const code = await ownerWithCode();
    const phone = openPhone(project);
    await startOnDevice(phone);
    await phone.account.createAccount(ana);
    await phone.connection.join({ code, displayName: "Ana" });
    await project.db.query("update public.household_members set role = 'viewer' where display_name = 'Ana'");
    expect(dataOf(await phone.connection.check())).toMatchObject({ kind: "two", canAdd: false });
  });
});
