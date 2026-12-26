import { Drawer, DrawerBody, DrawerContent, DrawerTitle } from "@listbud/ui";
import { useNavigate } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { addChoices } from "./addChoices";

type Props = { open: boolean; onOpenChange: (open: boolean) => void };

export function AddSheet({ open, onOpenChange }: Props) {
  const { t } = useTranslation("nav");
  const navigate = useNavigate();
  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <DrawerContent aria-describedby={undefined}>
        <DrawerTitle>{t("add.title")}</DrawerTitle>
        <DrawerBody>
          <ul className="divide-y divide-hairline">
            {addChoices.map(({ to, name, icon: Icon }) => (
              <li key={to}>
                <button
                  type="button"
                  onClick={() => {
                    onOpenChange(false);
                    void navigate({ to });
                  }}
                  className="flex min-h-16 w-full items-center gap-3 text-left text-body text-ink focus-visible:-outline-offset-2"
                >
                  <Icon aria-hidden className="size-6 text-ink-muted" />
                  {t(`add.${name}`)}
                </button>
              </li>
            ))}
          </ul>
        </DrawerBody>
      </DrawerContent>
    </Drawer>
  );
}
