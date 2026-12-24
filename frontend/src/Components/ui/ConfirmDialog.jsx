import { useEffect, useRef } from "react";
import { Ban, Trash2 } from "lucide-react";
import { Dialog } from "./Dialog";
import { Button } from "./Button";
import { Spinner } from "./Spinner";

export function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title,
  description,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  variant = "danger",
  pending = false,
  children,
}) {
  const cancelRef = useRef(null);
  const isDanger = variant === "danger";
  const Icon = isDanger ? Trash2 : Ban;

  useEffect(() => {
    if (open) cancelRef.current?.focus();
  }, [open]);

  if (!open) return null;

  return (
    <Dialog open onClose={pending ? () => {} : onClose} title={title} description={description}>
      <div className="flex gap-3">
        <span
          className={
            isDanger
              ? "flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-destructive/10 text-destructive"
              : "flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-muted text-muted-foreground"
          }
          aria-hidden="true"
        >
          <Icon className="h-4 w-4" />
        </span>
        <div className="min-w-0 flex-1 space-y-3">
          {children}
          <div className="flex flex-col-reverse gap-2 pt-1 sm:flex-row sm:justify-end">
            <Button ref={cancelRef} variant="outline" onClick={onClose} disabled={pending}>
              {cancelLabel}
            </Button>
            <Button
              variant={isDanger ? "destructive" : "primary"}
              onClick={() => !pending && onConfirm?.()}
              disabled={pending}
            >
              {pending ? <Spinner size="sm" /> : <Icon className="h-4 w-4" />}
              {confirmLabel}
            </Button>
          </div>
        </div>
      </div>
    </Dialog>
  );
}

export default ConfirmDialog;
