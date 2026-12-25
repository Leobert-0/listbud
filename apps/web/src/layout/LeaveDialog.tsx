import { Button, Dialog, DialogActions, DialogContent, DialogDescription, DialogTitle } from "@listbud/ui";

type Props = {
  open: boolean;
  words: { title: string; message: string; keep: string; leave: string };
  onKeep: () => void;
  onLeave: () => void;
};

/** Asks before something is lost. Escape and a tap outside keep it. */
export function LeaveDialog({ open, words, onKeep, onLeave }: Props) {
  return (
    <Dialog open={open} onOpenChange={(next) => !next && onKeep()}>
      <DialogContent>
        <DialogTitle>{words.title}</DialogTitle>
        <DialogDescription>{words.message}</DialogDescription>
        <DialogActions>
          <Button variant="slate" onClick={onKeep}>
            {words.keep}
          </Button>
          <Button variant="link" className="justify-self-center" onClick={onLeave}>
            {words.leave}
          </Button>
        </DialogActions>
      </DialogContent>
    </Dialog>
  );
}
