import type { OnlineHousehold } from "@listbud/data";
import { err, householdSchema, type JoinInput, memberSchema, ok, type Result, type Role } from "@listbud/domain";
import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";
import { toAppError } from "./errors";

const householdRow = z.object({ id: z.string(), name: z.string(), currency: z.string(), created_by: z.string() });
const memberRow = z.object({
  household_id: z.string(),
  user_id: z.string(),
  display_name: z.string(),
  role: z.string(),
  joined_at: z.string(),
});

type MemberId = { householdId: string; userId: string };

/** The households of the account, and the functions of the server that change who is in them. */
export type HouseholdClient = {
  /** The one that was joined last comes first. */
  list(userId: string): Promise<Result<OnlineHousehold[]>>;
  /** "taken": somebody else has this ID, or this person made the household and has left it. */
  create(input: { id: string; name: string; displayName: string }): Promise<Result<"created" | "taken">>;
  /** Returns the ID of the household. */
  join(input: JoinInput): Promise<Result<string>>;
  /** Makes a code for one person, for 7 days. */
  invite(householdId: string): Promise<Result<string>>;
  /** Nothing happens when they are not in the household any more. */
  setRole(member: MemberId, role: Role): Promise<Result<void>>;
  /** Also for leaving. */
  remove(member: MemberId): Promise<Result<void>>;
};

export function createHouseholdClient(supabase: SupabaseClient): HouseholdClient {
  return {
    async list(userId) {
      const context = "[sync/households.list]";
      const [households, members] = await Promise.all([
        supabase.from("households").select("id,name,currency,created_by"),
        supabase
          .from("household_members")
          .select("household_id,user_id,display_name,role,joined_at")
          .order("joined_at"),
      ]);
      const error = households.error ?? members.error;
      if (error) return err(toAppError(error, context));
      const everybody = memberRow
        .array()
        .parse(members.data)
        .map((row) =>
          memberSchema.parse({
            householdId: row.household_id,
            userId: row.user_id,
            displayName: row.display_name,
            role: row.role,
            joinedAt: row.joined_at,
          }),
        );
      const joinedAt = (id: string) =>
        everybody.findIndex((member) => member.householdId === id && member.userId === userId);
      return ok(
        householdRow
          .array()
          .parse(households.data)
          .map(({ created_by, ...row }) => ({
            household: householdSchema.parse({ ...row, createdBy: created_by }),
            members: everybody.filter(({ householdId }) => householdId === row.id),
          }))
          .sort((a, b) => joinedAt(b.household.id) - joinedAt(a.household.id)),
      );
    },

    async create({ id, name, displayName }) {
      const { error } = await supabase.rpc("create_household", { p_id: id, p_name: name, p_display_name: displayName });
      if (error?.code === "23505") return ok("taken");
      return error ? err(toAppError(error, "[sync/households.create]")) : ok("created");
    },

    async join({ code, displayName }) {
      const { data, error } = await supabase.rpc("join_household", { p_code: code, p_display_name: displayName });
      return error ? err(toAppError(error, "[sync/households.join]")) : ok(z.string().parse(data));
    },

    async invite(householdId) {
      const { data, error } = await supabase.rpc("create_invite", { p_household_id: householdId });
      return error ? err(toAppError(error, "[sync/households.invite]")) : ok(z.string().parse(data));
    },

    async setRole({ householdId, userId }, role) {
      const target = { p_household_id: householdId, p_user_id: userId, p_role: role };
      const { error } = await supabase.rpc("set_member_role", target);
      const isGone = error?.code === "P0002";
      return error && !isGone ? err(toAppError(error, "[sync/households.setRole]")) : ok(undefined);
    },

    async remove({ householdId, userId }) {
      const { error } = await supabase.rpc("remove_member", { p_household_id: householdId, p_user_id: userId });
      return error ? err(toAppError(error, "[sync/households.remove]")) : ok(undefined);
    },
  };
}
