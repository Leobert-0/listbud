import type { RotateDeg } from "@listbud/receipts";
import { toast } from "@listbud/ui";
import { Navigate, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { PhotoShell } from "@/layout/PhotoShell";
import { UnsavedChangesGuard } from "@/layout/UnsavedChangesGuard";
import { useGoBack } from "@/lib/useGoBack";
import { useCapture } from "@/providers/CaptureProvider";
import { type Destination, LinkSheet } from "./LinkSheet";
import { ReviewPhoto } from "./ReviewPhoto";

/** M-13 */
export function ReviewScreen() {
  const { t } = useTranslation("receipts");
  const goBack = useGoBack();
  const navigate = useNavigate();
  const { draft, state, send, save } = useCapture();
  const [rotateDeg, setRotateDeg] = useState<RotateDeg>(0);
  const [linkOpen, setLinkOpen] = useState(false);
  const isOver = state === "saved" || state === "cancelled";

  // biome-ignore lint/correctness/useExhaustiveDependencies: only for somebody who comes back here after a photo was saved
  useEffect(() => {
    if (isOver) send({ type: "START" });
  }, []);

  const choose = async (destination: Destination) => {
    setLinkOpen(false);
    const receipt = await save({ rotateDeg, linkedTo: destination.type === "record" ? destination.link : null });
    if (!receipt) return;
    if (destination.type === "newExpense") {
      void navigate({ to: "/expenses/new", search: { photo: receipt.id }, replace: true, ignoreBlocker: true });
      return;
    }
    toast(destination.type === "record" ? t("done.linked", { name: destination.name }) : t("done.later"));
    goBack({ saved: true });
  };

  // After a reload the photo is gone, and there is nothing to look at.
  if (!draft && !isOver) return <Navigate to="/capture" replace ignoreBlocker />;
  // The screen that comes next is on its way.
  if (!draft) return <PhotoShell title={t("review.title")} photo={null} controls={null} />;
  return (
    <>
      <ReviewPhoto
        key={draft.id}
        draft={draft}
        onClose={() => goBack()}
        onUse={(turned) => {
          setRotateDeg(turned);
          setLinkOpen(true);
        }}
      />
      <LinkSheet open={linkOpen} onOpenChange={setLinkOpen} onChoose={(destination) => void choose(destination)} />
      <UnsavedChangesGuard
        when
        onLeave={() => send({ type: "CANCEL" })}
        words={{
          title: t("leave.title"),
          message: t("leave.message"),
          keep: t("leave.keep"),
          leave: t("leave.leave"),
        }}
      />
    </>
  );
}
