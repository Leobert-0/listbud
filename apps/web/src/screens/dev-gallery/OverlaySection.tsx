import { builtInCategories } from "@listbud/ledger";
import {
  Button,
  Dialog,
  DialogActions,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
  Drawer,
  DrawerBody,
  DrawerContent,
  DrawerTitle,
  DrawerTrigger,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  Tooltip,
  toast,
} from "@listbud/ui";
import { Pencil, Share2, X } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Section } from "./Section";

export function OverlaySection() {
  const { t } = useTranslation(["common", "categories", "errors"]);
  return (
    <>
      <Section title="Dialog">
        <div className="flex flex-wrap gap-3">
          <Dialog>
            <DialogTrigger asChild>
              <Button variant="slate">Default dialog</Button>
            </DialogTrigger>
            <DialogContent>
              <DialogTitle>Leave without saving?</DialogTitle>
              <DialogDescription>What you typed on this form will be gone.</DialogDescription>
              <DialogActions>
                <DialogClose asChild>
                  <Button variant="slate">Keep editing</Button>
                </DialogClose>
                <DialogClose asChild>
                  <Button variant="link" className="justify-self-center">
                    Leave
                  </Button>
                </DialogClose>
              </DialogActions>
            </DialogContent>
          </Dialog>
          <Dialog>
            <DialogTrigger asChild>
              <Button variant="danger">Danger dialog</Button>
            </DialogTrigger>
            <DialogContent tone="danger">
              <DialogTitle>Delete this household?</DialogTitle>
              <DialogDescription>
                Every bill, expense and receipt goes with it. This cannot be undone.
              </DialogDescription>
              <DialogActions>
                <DialogClose asChild>
                  <Button variant="danger">Delete household</Button>
                </DialogClose>
                <DialogClose asChild>
                  <Button variant="link" className="justify-self-center">
                    {t("action.cancel")}
                  </Button>
                </DialogClose>
              </DialogActions>
            </DialogContent>
          </Dialog>
        </div>
      </Section>
      <Section title="Drawer">
        <div className="flex flex-wrap gap-3">
          <Drawer>
            <DrawerTrigger asChild>
              <Button variant="slate">Short sheet</Button>
            </DrawerTrigger>
            <DrawerContent aria-describedby={undefined}>
              <DrawerTitle>Add</DrawerTitle>
              <SheetRows labels={["Photo of a receipt", "Expense", "Bill"]} />
            </DrawerContent>
          </Drawer>
          <Drawer>
            <DrawerTrigger asChild>
              <Button variant="slate">Full sheet</Button>
            </DrawerTrigger>
            <DrawerContent height="full" aria-describedby={undefined}>
              <DrawerTitle>All categories</DrawerTitle>
              <SheetRows labels={builtInCategories.map(({ id }) => t(`categories:${id}.name`))} />
            </DrawerContent>
          </Drawer>
        </div>
      </Section>
      <Section title="Menu">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="slate" className="justify-self-start">
              Open menu
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start">
            <DropdownMenuItem>
              <Pencil aria-hidden />
              Edit
            </DropdownMenuItem>
            <DropdownMenuItem disabled>
              <Share2 aria-hidden />
              Share, disabled
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem tone="danger">
              <X aria-hidden />
              {t("action.delete")}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </Section>
      <Section title="Tooltip">
        <Tooltip text="Edit this bill">
          <Button variant="icon" aria-label="Edit this bill" className="justify-self-start">
            <Pencil aria-hidden />
          </Button>
        </Tooltip>
      </Section>
      <Section title="Toaster">
        <div className="flex flex-wrap gap-3">
          <Button variant="slate" onClick={() => toast("Expense saved")}>
            Default
          </Button>
          <Button
            variant="slate"
            onClick={() =>
              toast("Expense deleted", {
                action: { label: t("action.undo"), onClick: () => toast("Expense restored") },
              })
            }
          >
            With an action
          </Button>
          <Button variant="slate" onClick={() => toast.success("Backup saved")}>
            Success
          </Button>
          <Button variant="slate" onClick={() => toast.error(t("errors:files.failed"))}>
            Error
          </Button>
        </div>
      </Section>
    </>
  );
}

function SheetRows({ labels }: { labels: readonly string[] }) {
  return (
    <DrawerBody>
      <ul className="divide-y divide-hairline">
        {labels.map((label) => (
          <li key={label}>
            <button type="button" className="min-h-16 w-full text-left text-body text-ink">
              {label}
            </button>
          </li>
        ))}
      </ul>
    </DrawerBody>
  );
}
