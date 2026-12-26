import type { Centavos, LocalDate } from "@listbud/domain";
import { CloudUpload, FileText, ImageOff, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { cn } from "../../lib/cn";
import { useDomainHelpers } from "../../lib/domainHelpers";
import { useLanguage } from "../../lib/useLanguage";
import { Skeleton } from "../../primitives/skeleton";
import { Money } from "../money/Money";

type Props = {
  /** The bill or the shop. Null when the receipt is not linked to a record. */
  name: string | null;
  /** Null when it is not known. */
  amount: Centavos | null;
  /** Only read aloud, because two receipts of one bill look the same without it. */
  takenOn: LocalDate;
  /** Undefined while loading, null when the photo is not on this device. */
  url: string | null | undefined;
  isPdf?: boolean;
  /** What the sync is doing with the photo. */
  transfer?: "uploading" | "downloading";
  /** It is open in the side panel. */
  isOpen?: boolean;
  onPress?: () => void;
};

/** One photo in the grid of receipts. The photo shows the top, where the name of the shop is. */
export function ReceiptTile({ name, amount, takenOn, url, isPdf = false, transfer, isOpen = false, onPress }: Props) {
  const { t } = useTranslation("receipts");
  const { formatLocalDate } = useDomainHelpers();
  const language = useLanguage();
  const content = (
    <>
      <span className="relative block aspect-3/4 overflow-hidden rounded-sm border border-hairline bg-surface">
        {isPdf ? (
          <Placeholder icon={FileText}>PDF</Placeholder>
        ) : transfer === "downloading" ? (
          <>
            <Skeleton shape="tile" className="size-full rounded-none" />
            <span className="sr-only">{t("tile.downloading")}</span>
          </>
        ) : url === null ? (
          <Placeholder icon={ImageOff}>{t("tile.missing")}</Placeholder>
        ) : url === undefined ? (
          <Skeleton shape="tile" className="size-full rounded-none" />
        ) : (
          <img src={url} alt="" className="size-full object-cover object-top" />
        )}
        {transfer === "uploading" ? (
          <span className="absolute right-1 bottom-1 grid size-7 place-items-center rounded-full bg-navy text-on-dark">
            <CloudUpload aria-hidden className="size-4" />
            <span className="sr-only">{t("tile.uploading")}</span>
          </span>
        ) : null}
      </span>
      <span className="mt-2 block text-caption">
        <span className={cn("line-clamp-3 wrap-anywhere", name === null ? "text-mute" : "font-medium text-ink")}>
          {name ?? t("filter.unlinked")}
        </span>
        {amount === null ? null : (
          <span className="block text-ink-muted">
            <Money amount={amount} />
          </span>
        )}
        <span className="sr-only">{formatLocalDate(takenOn, language, "short")}</span>
      </span>
    </>
  );
  return (
    <li className="relative min-w-0">
      {onPress ? (
        <button
          type="button"
          onClick={onPress}
          aria-current={isOpen || undefined}
          className={cn("block w-full rounded-sm text-left", isOpen && "outline-2 outline-ink outline-offset-4")}
        >
          {content}
        </button>
      ) : (
        content
      )}
    </li>
  );
}

function Placeholder({ icon: Icon, children }: { icon: LucideIcon; children: ReactNode }) {
  return (
    <span className="grid size-full content-center justify-items-center gap-2 p-2 text-center text-caption text-mute">
      <Icon aria-hidden className="size-6" />
      {children}
    </span>
  );
}
