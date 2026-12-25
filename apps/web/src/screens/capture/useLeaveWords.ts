import { useTranslation } from "react-i18next";

/** For the question before a photo is given up. */
export function useLeaveWords() {
  const { t } = useTranslation("receipts");
  return { title: t("leave.title"), message: t("leave.message"), keep: t("leave.keep"), leave: t("leave.leave") };
}
