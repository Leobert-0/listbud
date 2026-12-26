import { ErrorNote } from "@listbud/ui";
import { useTranslation } from "react-i18next";
import { StackShell } from "@/layout/StackShell";
import { useCategoryLookup, useCurrentMember } from "@/lib/queries";
import { useNotificationPermission, useReminderPlan } from "@/lib/reminderQueries";
import { useToday } from "@/lib/useToday";
import { ComingReminders } from "./ComingReminders";
import { PermissionNote } from "./PermissionNote";
import { ReminderSettings } from "./ReminderSettings";
import { RemindersSkeleton } from "./RemindersSkeleton";

/** M-20 */
export function RemindersScreen() {
  const { t } = useTranslation(["reminders", "errors"]);
  const today = useToday();
  const plan = useReminderPlan(today);
  const permission = useNotificationPermission();
  const member = useCurrentMember();
  const categoryOf = useCategoryLookup();
  const content = () => {
    const failed = [plan, permission].find(({ isError }) => isError);
    if (failed?.error) return <ErrorNote message={t(failed.error.messageKey)} onRetry={() => void failed.refetch()} />;
    if (!plan.data || !permission.data || !member) return <RemindersSkeleton />;
    const canEdit = member.role !== "viewer";
    return (
      <>
        <PermissionNote permission={permission.data} />
        <ComingReminders plan={plan.data} canEdit={canEdit} categoryOf={categoryOf} today={today} />
        <ReminderSettings withNotifications={permission.data !== "none"} canEdit={canEdit} />
      </>
    );
  };
  return <StackShell title={t("title")}>{content()}</StackShell>;
}
