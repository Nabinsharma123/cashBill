import DatePicker from "@/components/date-picker";
import NumberField from "@/components/NumberField";
import { Button } from "@/components/ui/button";
import { Combobox, ComboboxOption } from "@/components/ui/combobox";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { AlertVariant } from "@/constants/enums";
import { useAlert } from "@/context/AlertDialogContext";
import { formatINR, getTodayFormatted } from "@/lib/utils";
import { useGetAllParties } from "@/modules/party/hooks";
import { zodResolver } from "@hookform/resolvers/zod";
import React, { useEffect, useMemo } from "react";
import { Controller, useForm } from "react-hook-form";
import { TLedgerSchema } from "../schema";
import { ledgerFormSchema, LedgerFormSchemaType } from "../zod";

interface LedgerFormDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: TLedgerSchema["CreatePayload"]) => Promise<any>;
}

function getAmountColorClass(val: number): string {
  if (val < 0) return "text-destructive";
  if (val > 0) return "text-emerald-600";
  return "text-muted-foreground";
}

export const LedgerFormDialog: React.FC<LedgerFormDialogProps> = ({
  isOpen,
  onClose,
  onSubmit,
}) => {
  const { data: parties = [] } = useGetAllParties();
  const { showAlert } = useAlert();

  const {
    control,
    register,
    handleSubmit,
    reset,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<LedgerFormSchemaType>({
    resolver: zodResolver(ledgerFormSchema),
    defaultValues: {
      partyId: 0,
      entryDate: getTodayFormatted(),
      type: "CREDIT",
      amount: 0,
      description: "",
    },
  });

  useEffect(() => {
    if (isOpen) {
      reset({
        partyId: 0,
        entryDate: getTodayFormatted(),
        type: "CREDIT",
        amount: 0,
        description: "",
      });
    }
  }, [isOpen, reset]);

  const partyOptions: ComboboxOption[] = useMemo(
    () =>
      parties.map((p) => ({
        value: p.id,
        label: p.name,
        description: p.gstin || p.stateName,
        keywords: [p.name, p.gstin || "", p.stateName],
      })),
    [parties],
  );

  const selectedPartyId = watch("partyId");
  const entryType = watch("type");
  const amountValue = watch("amount") || 0;

  const selectedParty = useMemo(
    () => parties.find((p) => p.id === selectedPartyId) || null,
    [parties, selectedPartyId],
  );

  const currentAmount = selectedParty ? Number(selectedParty.amount) || 0 : 0;
  const postSaveAmount =
    entryType === "DEBIT"
      ? currentAmount - amountValue
      : currentAmount + amountValue;

  const onFormSubmit = async (data: LedgerFormSchemaType) => {
    try {
      await onSubmit({
        partyId: data.partyId,
        entryDate: data.entryDate,
        description: data.description,
        debit: data.type === "DEBIT" ? data.amount : 0,
        credit: data.type === "CREDIT" ? data.amount : 0,
      });
      reset();
      onClose();
    } catch (err: any) {
      showAlert({
        title: "Error Saving Ledger Entry",
        message: err?.message || String(err),
        variant: AlertVariant.DESTRUCTIVE,
      });
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-[520px]">
        <DialogHeader>
          <DialogTitle>Create Transaction Ledger Entry</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit(onFormSubmit)} className="space-y-4 py-2">
          <div className="space-y-1.5">
            <Label>Party / Buyer *</Label>
            <Controller
              name="partyId"
              control={control}
              render={({ field }) => (
                <Combobox
                  value={field.value || null}
                  onChange={(val) => field.onChange(Number(val) || 0)}
                  options={partyOptions}
                  placeholder="Select party..."
                  searchPlaceholder="Search party by name or GSTIN..."
                  emptyText="No parties found."
                />
              )}
            />
            {errors.partyId && (
              <p className="text-xs text-destructive">
                {errors.partyId.message}
              </p>
            )}
          </div>

          {selectedParty && (
            <div className="grid grid-cols-2 gap-3 rounded-md border border-border bg-muted/40 p-3">
              <div>
                <div className="text-xs text-muted-foreground">
                  Current Party Amount
                </div>
                <div
                  className={`text-base font-mono font-bold ${getAmountColorClass(currentAmount)}`}
                >
                  ₹ {formatINR(currentAmount)}
                </div>
              </div>
              <div className="text-right">
                <div className="text-xs text-muted-foreground">
                  Post-Save Amount
                </div>
                <div
                  className={`text-base font-mono font-bold ${getAmountColorClass(postSaveAmount)}`}
                >
                  ₹ {formatINR(postSaveAmount)}
                </div>
              </div>
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Entry Date *</Label>
              <div>
                <Controller
                  name="entryDate"
                  control={control}
                  render={({ field }) => (
                    <DatePicker
                      value={field.value}
                      onChange={(val) => field.onChange(val || "")}
                    />
                  )}
                />
              </div>
              {errors.entryDate && (
                <p className="text-xs text-destructive">
                  {errors.entryDate.message}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label>Transaction Type *</Label>
              <Controller
                name="type"
                control={control}
                render={({ field }) => (
                  <div className="grid grid-cols-2 gap-2">
                    <Button
                      type="button"
                      variant={field.value === "CREDIT" ? "default" : "outline"}
                      className={
                        field.value === "CREDIT"
                          ? "bg-emerald-600 hover:bg-emerald-700 text-white"
                          : "text-emerald-600 border-emerald-600/30 hover:bg-emerald-50"
                      }
                      onClick={() => field.onChange("CREDIT")}
                    >
                      Credit (+)
                    </Button>
                    <Button
                      type="button"
                      variant={
                        field.value === "DEBIT" ? "destructive" : "outline"
                      }
                      className={
                        field.value === "DEBIT"
                          ? ""
                          : "text-destructive border-destructive/30 hover:bg-destructive/10"
                      }
                      onClick={() => field.onChange("DEBIT")}
                    >
                      Debit (-)
                    </Button>
                  </div>
                )}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label
              htmlFor="ledger-amount"
              className={
                entryType === "DEBIT"
                  ? "text-destructive"
                  : "text-emerald-600"
              }
            >
              {entryType === "DEBIT" ? "Debit Amount (₹) *" : "Credit Amount (₹) *"}
            </Label>
            <Controller
              name="amount"
              control={control}
              render={({ field }) => (
                <NumberField
                  id="ledger-amount"
                  min={0}
                  step="0.01"
                  value={field.value ?? 0}
                  onValueChange={field.onChange}
                />
              )}
            />
            {errors.amount && (
              <p className="text-xs text-destructive">
                {errors.amount.message}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="ledger-description">Description</Label>
            <Textarea
              id="ledger-description"
              rows={2}
              placeholder="Payment mode, cheque/UTR reference, or remarks..."
              {...register("description")}
            />
          </div>

          <DialogFooter className="pt-2">
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? "Saving..." : "Save Entry"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};
