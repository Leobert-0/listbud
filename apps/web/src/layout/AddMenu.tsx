import { Button, DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@listbud/ui";
import { Link, useNavigate } from "@tanstack/react-router";
import { Plus } from "lucide-react";
import { useTranslation } from "react-i18next";
import { addChoices } from "./addChoices";
import type { Place } from "./place";

const direct = { bills: "/bills/new", expenses: "/expenses/new" } as const;

/** The Add button of the wide layout. Bills and Expenses open their own form at once, as on a phone. */
export function AddMenu({ place }: { place: Place }) {
  const { t } = useTranslation("nav");
  const navigate = useNavigate();
  // A form or a record has a mint button of its own, and there is one on a screen.
  const variant = place.kind === "tab" ? "primary" : "slate";
  const icon = <Plus aria-hidden className="size-5" />;
  const name = "tab" in place ? place.tab.name : null;
  if (name === "bills" || name === "expenses") {
    return (
      <Button variant={variant} asChild>
        <Link to={direct[name]}>
          {icon}
          {t("add.action")}
        </Link>
      </Button>
    );
  }
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant={variant} icon={icon}>
          {t("add.action")}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent>
        {addChoices.map(({ to, name: choice, icon: Icon }) => (
          <DropdownMenuItem key={to} onSelect={() => void navigate({ to })}>
            <Icon aria-hidden />
            {t(`add.${choice}`)}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
