import { Button, Input } from "@listbud/ui";
import { Eye, EyeOff } from "lucide-react";
import { type ComponentProps, useState } from "react";
import { useTranslation } from "react-i18next";

export function PasswordInput(props: Omit<ComponentProps<typeof Input>, "type" | "icon">) {
  const { t } = useTranslation("welcome");
  const [shown, setShown] = useState(false);
  const Icon = shown ? EyeOff : Eye;
  return (
    <div className="relative">
      <Input {...props} type={shown ? "text" : "password"} className="pr-12" autoCapitalize="none" spellCheck={false} />
      <Button
        variant="icon"
        aria-label={t("account.showPassword")}
        aria-pressed={shown}
        onClick={() => setShown(!shown)}
        className="absolute inset-y-0 right-0"
      >
        <Icon aria-hidden />
      </Button>
    </div>
  );
}
