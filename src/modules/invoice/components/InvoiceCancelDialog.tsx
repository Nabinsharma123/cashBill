import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { AlertVariant } from "@/constants/enums";
import { useAlert } from "@/context/AlertDialogContext";
import { formatINR } from "@/lib/utils";
import React, { useEffect, useState } from "react";
import { TInvoiceSchema } from "../schema";

interface InvoiceCancelDialogProps {
  isOpen: boolean;
  invoice: TInvoiceSchema["Doc"] | null;
  onClose: () => void;
  onConfirm: (payload: {
    reason: string;
    createReversalLedger: boolean;
  }) => Promise<any>;
}

export const InvoiceCancelDialog: React.FC<InvoiceCancelDialogProps> = ({
  isOpen,
  invoice,
  onClose,
  onConfirm,
}) => {
  const [reason, setReason] = useState("");
  const [createReversalLedger, setCreateReversalLedger] = useState(true);
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { showAlert } = useAlert();

  useEffect(() => {
    if (isOpen) {
      setReason("");
      setCreateReversalLedger(true);
      setError("");
    }
  }, [isOpen, invoice?.id]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = reason.trim();
    if (!trimmed) {
      setError("Please enter a cancellation reason.");
      return;
    }

    setIsSubmitting(true);
    try {
      await onConfirm({
        reason: trimmed,
        createReversalLedger,
      });
      onClose();
    } catch (err: any) {
      showAlert({
        title: "Cancellation Failed",
        message: err?.message || String(err),
        variant: AlertVariant.DESTRUCTIVE,
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-[480px]">
        <DialogHeader>
          <DialogTitle>Cancel Invoice</DialogTitle>
          <DialogDescription>
            {invoice
              ? `Cancel invoice ${invoice.invoiceNo} (₹ ${formatINR(invoice.totalAmount)}) for ${invoice.partyName}.`
              : "Provide a reason for canceling this invoice."}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 py-2">
          <div className="space-y-1.5">
            <Label htmlFor="cancel-reason">Cancellation Reason *</Label>
            <Textarea
              id="cancel-reason"
              rows={3}
              placeholder="Enter reason for canceling this invoice..."
              value={reason}
              onChange={(e) => {
                setReason(e.target.value);
                if (error) setError("");
              }}
            />
            {error && <p className="text-xs text-destructive">{error}</p>}
          </div>

          <label className="flex items-start gap-2.5 rounded-md border border-border bg-muted/40 p-3 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={createReversalLedger}
              onChange={(e) => setCreateReversalLedger(e.target.checked)}
              className="mt-0.5 h-4 w-4 rounded border-input accent-primary cursor-pointer"
            />
            <span className="text-sm leading-snug text-foreground">
              Also record a credit ledger entry to reverse this invoice amount
              {invoice ? ` (₹ ${formatINR(invoice.totalAmount)})` : ""}
            </span>
          </label>

          <DialogFooter className="pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={isSubmitting}
            >
              Close
            </Button>
            <Button
              type="submit"
              variant="destructive"
              disabled={isSubmitting}
            >
              {isSubmitting ? "Canceling..." : "Confirm Cancellation"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};
