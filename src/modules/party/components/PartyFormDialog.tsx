import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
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
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { AlertVariant } from "@/constants/enums";
import { useAlert } from "@/context/AlertDialogContext";
import { zodResolver } from "@hookform/resolvers/zod";
import React, { useEffect } from "react";
import { Controller, useForm } from "react-hook-form";
import { TPartySchema } from "../schema";
import { partyFormSchema, PartyFormSchemaType } from "../zod";

interface PartyFormDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: PartyFormSchemaType) => Promise<any>;
  initialData?: TPartySchema["Doc"] | null;
}

export const PartyFormDialog: React.FC<PartyFormDialogProps> = ({
  isOpen,
  onClose,
  onSubmit,
  initialData,
}) => {
  const {
    control,
    handleSubmit,
    reset,
    formState: { isSubmitting },
  } = useForm<PartyFormSchemaType>({
    resolver: zodResolver(partyFormSchema),
    defaultValues: {
      name: "",
      address: "",
      gstin: "",
      stateName: "",
    },
  });

  useEffect(() => {
    if (initialData) {
      reset({
        name: initialData.name,
        address: initialData.address,
        gstin: initialData.gstin ?? "",
        stateName: initialData.stateName,
      });
    } else {
      reset({
        name: "",
        address: "",
        gstin: "",
        stateName: "",
      });
    }
  }, [initialData, reset, isOpen]);

  const { showAlert } = useAlert();

  const onFormSubmit = async (data: PartyFormSchemaType) => {
    try {
      await onSubmit(data);
      reset();
      onClose();
    } catch (err: any) {
      showAlert({
        title: "Error Saving Party",
        message: err.message || String(err),
        variant: AlertVariant.DESTRUCTIVE,
      });
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>
            {initialData ? "Edit Party (Buyer)" : "Add New Party (Buyer)"}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit(onFormSubmit)} className="space-y-4 py-2">
          <Controller
            control={control}
            name="name"
            render={({ field, fieldState }) => (
              <Field>
                <FieldLabel required>Party / Buyer Name</FieldLabel>
                <FieldContent>
                  <Input {...field} />
                  {fieldState?.invalid && (
                    <FieldError errors={[fieldState?.error]} />
                  )}
                </FieldContent>
              </Field>
            )}
          />

          <Controller
            control={control}
            name="address"
            render={({ field, fieldState }) => (
              <Field>
                <FieldLabel required>Address</FieldLabel>
                <FieldContent>
                  <Textarea rows={3} {...field} />
                  {fieldState?.invalid && (
                    <FieldError errors={[fieldState?.error]} />
                  )}
                </FieldContent>
              </Field>
            )}
          />

          <div className="grid grid-cols-2 gap-3">
            <Controller
              control={control}
              name="gstin"
              render={({ field, fieldState }) => (
                <Field>
                  <FieldLabel>GSTIN/UIN</FieldLabel>
                  <FieldContent>
                    <Input
                      {...field}
                      value={field.value ?? ""}
                      onChange={(e) =>
                        field.onChange(e.target.value.toUpperCase())
                      }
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
              name="stateName"
              render={({ field, fieldState }) => (
                <Field>
                  <FieldLabel required>State Name & Code</FieldLabel>
                  <FieldContent>
                    <Input {...field} />
                    {fieldState?.invalid && (
                      <FieldError errors={[fieldState?.error]} />
                    )}
                  </FieldContent>
                </Field>
              )}
            />
          </div>

          <DialogFooter className="pt-4">
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting
                ? "Saving..."
                : initialData
                  ? "Save Changes"
                  : "Create Party"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};
