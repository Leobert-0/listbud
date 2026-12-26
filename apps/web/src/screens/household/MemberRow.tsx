import type { Member, Role } from "@listbud/domain";
import {
  Button,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  InitialsAvatar,
  ListRow,
} from "@listbud/ui";
import { EllipsisVertical } from "lucide-react";
import { useTranslation } from "react-i18next";

const ROLES: readonly Role[] = ["owner", "member", "viewer"];

type Props = {
  member: Member;
  isMe: boolean;
  /** Only for an owner, and not on their own row: for themselves, they leave. */
  onRole?: (role: Role) => void;
  onRemove?: () => void;
};

export function MemberRow({ member, isMe, onRole, onRemove }: Props) {
  const { t } = useTranslation("household");
  const name = member.displayName;
  return (
    <ListRow
      leading={<InitialsAvatar name={name} />}
      title={isMe ? t("you", { name }) : name}
      subtitle={t(`role.${member.role}`)}
      trailing={
        onRole && onRemove ? (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="icon" className="-mr-3" aria-label={t("menu.label", { name })}>
                <EllipsisVertical aria-hidden />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent>
              {ROLES.filter((role) => role !== member.role).map((role) => (
                <DropdownMenuItem key={role} onSelect={() => onRole(role)}>
                  {t(`menu.${role}`)}
                </DropdownMenuItem>
              ))}
              <DropdownMenuSeparator />
              <DropdownMenuItem tone="danger" onSelect={onRemove}>
                {t("menu.remove")}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        ) : null
      }
    />
  );
}
