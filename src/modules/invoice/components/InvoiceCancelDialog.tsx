import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Field,
  FieldContent,
  FieldError,
  FieldLabel,
} from "@/components/ui/field";
import { Textarea } from "@/components/ui/textarea";
import { AlertVariant } from "@/constants/enums";
import { useAlert } from "@/context/AlertDialogContext";
import { formatINR } from "@/lib/utils";
import { zodResolver } from "@hookform/resolvers/zod";
import React, { useEffect } from "react";
import { Controller, useForm } from "react-hook-form";
import { TInvoiceSchema } from "../schema";
import { invoiceCancelSchema, InvoiceCancelSchemaType } from "../zod";

interface InvoiceCancelDialogProps {
  isOpen: boolean;
  invoice: TInvoiceSchema["Doc"] | null;
  onClose: () => void;
  onConfirm: (payload: InvoiceCancelSchemaType) => Promise<any>;
}

export const InvoiceCancelDialog: React.FC<InvoiceCancelDialogProps> = ({
  isOpen,
  invoice,
  onClose,
  onConfirm,
}) => {
  const { showAlert } = useAlert();

  const {
    control,
    handleSubmit,
    reset,
    formState: { isSubmitting },
  } = useForm<InvoiceCancelSchemaType>({
    resolver: zodResolver(invoiceCancelSchema),
    defaultValues: {
      reason: "",
      createReversalLedger: true,
    },
  });

  useEffect(() => {
    if (isOpen) {
      reset({
        reason: "",
        createReversalLedger: true,
      });
    }
  }, [isOpen, invoice?.id, reset]);

  const onFormSubmit = async (data: InvoiceCancelSchemaType) => {
    try {
      await onConfirm(data);
      reset();
      onClose();
    } catch (err: any) {
      showAlert({
        title: "Cancellation Failed",
        message: err?.message || String(err),
        variant: AlertVariant.DESTRUCTIVE,
      });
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

        <form onSubmit={handleSubmit(onFormSubmit)} className="space-y-4 py-2">
          <Controller
            control={control}
            name="reason"
            render={({ field, fieldState }) => (
              <Field>
                <FieldLabel required>Cancellation Reason</FieldLabel>
                <FieldContent>
                  <Textarea
                    rows={3}
                    placeholder="Enter reason for canceling this invoice..."
                    {...field}
                  />
                  {fieldState?.invalid && (
                    <FieldError errors={[fieldState?.error]} />
                  )}
                </FieldContent>
              </Field>
            )}
          />

          <Controller
            control={control}
            name="createReversalLedger"
            render={({ field }) => (
              <Field>
                <FieldContent>
                  <label className="flex items-start gap-2.5 rounded-md border border-border bg-muted/40 p-3 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={field.value}
                      onChange={(e) => field.onChange(e.target.checked)}
                      className="mt-0.5 h-4 w-4 rounded border-input accent-primary cursor-pointer"
                    />
                    <span className="text-sm leading-snug text-foreground">
                      Also record a credit ledger entry to reverse this invoice
                      amount
                      {invoice ? ` (₹ ${formatINR(invoice.totalAmount)})` : ""}
                    </span>
                  </label>
                </FieldContent>
              </Field>
            )}
          />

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
