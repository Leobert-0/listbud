import { Button } from "@listbud/ui";
import { ArrowLeft } from "lucide-react";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useGoBack } from "@/lib/useGoBack";

type Props = {
  title: string;
  /** One, such as a menu. */
  action?: ReactNode;
  /** An ActionBand. */
  footer?: ReactNode;
  children: ReactNode;
};

/** Detail, form and settings screens. No tab bar and no Add button. */
export function StackShell({ title, action, footer, children }: Props) {
  const { t } = useTranslation("common");
  const goBack = useGoBack();
  return (
    <div className="flex min-h-dvh flex-col bg-canvas">
      <header className="sticky top-0 z-sticky border-hairline border-b bg-surface pt-[var(--safe-top)]">
        <div className="mx-auto flex min-h-14 max-w-phone items-center gap-2 px-2">
          <Button variant="icon" aria-label={t("action.back")} onClick={() => goBack()}>
            <ArrowLeft aria-hidden />
          </Button>
          <h1 className="min-w-0 flex-1 text-body-strong">{title}</h1>
          {action}
        </div>
      </header>
      <main className="mx-auto grid w-full max-w-phone flex-1 content-start gap-8 px-4 pt-6 pb-[calc(var(--safe-bottom)+32px)]">
        {children}
      </main>
      {footer}
    </div>
  );
}
