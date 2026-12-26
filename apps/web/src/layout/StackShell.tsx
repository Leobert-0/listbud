import { Button, cn } from "@listbud/ui";
import { ArrowLeft, X } from "lucide-react";
import { type KeyboardEvent, type ReactNode, useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";
import { useCloseRecord } from "@/lib/useCloseRecord";
import { useFieldAboveKeyboard } from "@/lib/useFieldAboveKeyboard";
import { useGoBack } from "@/lib/useGoBack";
import { useKeyboardOpen } from "@/lib/useKeyboardOpen";
import { useSlot } from "./slot";

type Props = {
  title: string;
  /** One, such as a menu. */
  action?: ReactNode;
  /** An ActionBand. */
  footer?: ReactNode;
  children: ReactNode;
};

/**
 * Detail, form and settings screens. No tab bar and no Add button. In the wide layout it fills the side panel or the
 * content, and the top row has the first heading.
 */
export function StackShell({ title, action, footer, children }: Props) {
  const { t } = useTranslation("common");
  const slot = useSlot();
  const goBack = useGoBack();
  const closeRecord = useCloseRecord();
  const keyboardOpen = useKeyboardOpen();
  const titleBar = useRef<HTMLElement>(null);
  useFieldAboveKeyboard(titleBar);
  const isScreen = slot === "screen";
  const isPanel = slot === "record" || slot === "form";
  const panel = useRef<HTMLDivElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  // The keyboard follows a record into the side panel. A form puts the focus in its first field itself.
  useEffect(() => {
    if (isPanel && !panel.current?.contains(document.activeElement)) heading.current?.focus({ preventScroll: true });
  }, [isPanel]);
  // An open menu or dialog takes Escape for itself, and says so.
  const closeWithEscape = (event: KeyboardEvent) => {
    if (event.key !== "Escape" || event.defaultPrevented) return;
    if (slot === "record") closeRecord();
    else goBack();
  };
  const isPage = slot === "page" || slot === "top-page";
  const Title = isScreen ? "h1" : "h2";
  // The top row says the title of these already.
  const hasBar = slot !== "top-page" || Boolean(action);
  return (
    <div
      ref={panel}
      // Beside a list this is the main part of the page, together with its title.
      role={isScreen ? undefined : "main"}
      {...(isPanel && { onKeyDown: closeWithEscape })}
      className={cn("flex flex-col bg-canvas", isScreen ? "min-h-dvh" : "min-h-full")}
    >
      {hasBar ? (
        <header
          ref={titleBar}
          // Only the first bar of a page is its banner.
          role={isScreen ? undefined : "none"}
          className={cn(
            "sticky top-0 z-sticky",
            isPage ? "bg-canvas px-6 xl:px-14" : "border-hairline border-b bg-surface",
            isScreen && "pt-[var(--safe-top)]",
          )}
        >
          <div className={cn("flex min-h-14 items-center gap-2 px-2", isPage ? "max-w-172" : "mx-auto max-w-phone")}>
            {slot !== "screen" && slot !== "form" ? null : (
              <Button variant="icon" aria-label={t("action.back")} onClick={() => goBack()}>
                <ArrowLeft aria-hidden />
              </Button>
            )}
            {slot === "top-page" ? (
              <span className="flex-1" />
            ) : (
              <Title
                ref={heading}
                {...(isPanel && { tabIndex: -1 })}
                className={cn("min-w-0 flex-1 text-body-strong outline-none", slot === "record" && "pl-2")}
              >
                {title}
              </Title>
            )}
            {action}
            {slot === "record" ? (
              <Button variant="icon" aria-label={t("action.close")} onClick={closeRecord}>
                <X aria-hidden />
              </Button>
            ) : null}
          </div>
        </header>
      ) : null}
      {/* The same elements in every slot. Others would build the form again when a tablet is turned. */}
      <div role={isScreen ? "main" : undefined} className="flex w-full flex-1 flex-col">
        <div
          className={cn(
            "grid w-full flex-1 content-start gap-8 pb-[calc(var(--safe-bottom)+32px)]",
            isPage ? "max-w-184 px-8 xl:max-w-200 xl:px-16" : "mx-auto max-w-phone px-4",
            // The first choices of a form must fit above the keyboard of a small phone.
            isPage ? "pt-2" : keyboardOpen ? "pt-3" : "pt-6",
          )}
        >
          {children}
        </div>
        {footer}
      </div>
    </div>
  );
}
