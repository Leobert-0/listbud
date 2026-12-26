import type { Household, Member } from "@listbud/domain";
import { Button, ErrorNote, ListCard, SectionHeading, Skeleton } from "@listbud/ui";
import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { StackShell } from "@/layout/StackShell";
import { useMemberActions } from "@/lib/memberActions";
import { useCurrentMember, useHousehold, useMembers } from "@/lib/queries";
import { useIsSample } from "@/providers/DataProvider";
import { useCloud } from "@/providers/SyncProvider";
import { useSession } from "@/stores/session";
import { InviteCode } from "./InviteCode";
import { LeaveHousehold } from "./LeaveHousehold";
import { MemberRow } from "./MemberRow";
import { RemoveDialog } from "./RemoveDialog";

/** M-22 */
export function HouseholdScreen() {
  const { t } = useTranslation(["household", "errors"]);
  const household = useHousehold();
  const members = useMembers();
  const me = useCurrentMember();
  const content = () => {
    const failed = [household, members].find(({ isError }) => isError);
    if (failed?.error) return <ErrorNote message={t(failed.error.messageKey)} onRetry={() => void failed.refetch()} />;
    if (!household.data || !members.data || !me) return <Skeleton shape="row" />;
    return <People household={household.data} members={members.data} me={me} />;
  };
  return <StackShell title={t("title")}>{content()}</StackShell>;
}

function People({ household, members, me }: { household: Household; members: Member[]; me: Member }) {
  const { t } = useTranslation("household");
  const { isAvailable } = useCloud();
  const isSample = useIsSample();
  const isSignedIn = useSession(({ account }) => account !== null);
  const isShared = isSample || (isSignedIn && household.createdBy !== null);
  const isOwner = me.role === "owner";
  const { setRole, remove } = useMemberActions();
  const [removing, setRemoving] = useState<Member | null>(null);
  return (
    <>
      <section className="grid gap-3">
        <SectionHeading title={household.name} />
        <ListCard label={t("members")}>
          {members.map((member) => (
            <MemberRow
              key={member.userId}
              member={member}
              isMe={member.userId === me.userId}
              {...(isOwner &&
                isShared &&
                member.userId !== me.userId && {
                  onRole: (role) => void setRole(member, role),
                  onRemove: () => setRemoving(member),
                })}
            />
          ))}
        </ListCard>
        {members.length > 1 ? (
          <ul className="grid gap-1 text-caption text-mute">
            {(["owner", "member", "viewer"] as const).map((role) => (
              <li key={role}>{t(`roleHelp.${role}`)}</li>
            ))}
          </ul>
        ) : null}
      </section>
      {isAvailable && !isShared ? <NeedsAccount isSignedIn={isSignedIn} /> : null}
      {isShared && isOwner ? (
        // A code is used up when somebody joins, and the server cancels it when somebody leaves or gets another role.
        <InviteCode
          key={members.map(({ userId, role }) => `${userId} ${role}`).join()}
          household={household}
          isAlone={members.length === 1}
        />
      ) : null}
      {isShared && members.length > 1 ? (
        <LeaveHousehold
          household={household}
          isOnlyOwner={isOwner && members.filter(({ role }) => role === "owner").length === 1}
        />
      ) : null}
      <RemoveDialog member={removing} onClose={() => setRemoving(null)} onRemove={remove} />
    </>
  );
}

function NeedsAccount({ isSignedIn }: { isSignedIn: boolean }) {
  const { t } = useTranslation(["household", "settings"]);
  return (
    <div className="grid justify-items-start gap-4">
      <p className="text-body text-ink-muted">{t("empty.signIn")}</p>
      <Button variant="primary" asChild>
        {isSignedIn ? (
          <Link to="/sign-in/records">{t("settings:account.putOnline")}</Link>
        ) : (
          <Link to="/sign-in">{t("settings:account.signIn")}</Link>
        )}
      </Button>
    </div>
  );
}
